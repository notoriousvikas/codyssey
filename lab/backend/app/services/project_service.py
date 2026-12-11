from datetime import datetime, timezone
import re
from typing import Any, Dict, List, Optional
import uuid
from app.core.exceptions import NotFoundException
from app.schemas.project import (
    ProjectDetail,
    ProjectEvaluationResponse,
    ProjectListItem,
    ProjectSubmitRequest,
    RequirementEvaluation,
)


async def list_projects(
    db: Any,
    user_id: str,
    difficulty: Optional[str] = None,
    search: Optional[str] = None,
) -> List[ProjectListItem]:
    filt: Dict[str, Any] = {}
    if difficulty:
        filt["difficulty"] = difficulty
    if search:
        filt["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"tagline": {"$regex": search, "$options": "i"}},
            {"tags": {"$regex": search, "$options": "i"}},
        ]

    docs = await db["projects"].find(filt).sort("order", 1).to_list(length=50)
    progress = await db["user_progress"].find_one({"user_id": user_id}) or {}
    completed_ids = set(progress.get("completed_project_ids", []))
    scores = progress.get("project_scores", {})

    return [
        ProjectListItem(
            id=d["id"],
            slug=d["slug"],
            title=d["title"],
            difficulty=d["difficulty"],
            category=d.get("category", "Frontend / React"),
            tagline=d["tagline"],
            xp_reward=d.get("xp_reward", 150),
            estimated_hours=d.get("estimated_hours", 3),
            tags=d.get("tags", []),
            completed=d["id"] in completed_ids,
            best_score=scores.get(d["id"], 0),
        )
        for d in docs
    ]


async def get_project_detail(db: Any, slug_or_id: str, user_id: str) -> ProjectDetail:
    doc = await db["projects"].find_one(
        {"$or": [{"slug": slug_or_id}, {"id": slug_or_id}]}
    )
    if not doc:
        raise NotFoundException("Project", slug_or_id)

    progress = await db["user_progress"].find_one({"user_id": user_id}) or {}
    completed_ids = set(progress.get("completed_project_ids", []))
    scores = progress.get("project_scores", {})

    # Restore student's saved draft files if present
    saved_drafts = progress.get("project_drafts", {})
    files = saved_drafts.get(doc["id"], doc["files"])

    return ProjectDetail(
        id=doc["id"],
        slug=doc["slug"],
        title=doc["title"],
        difficulty=doc["difficulty"],
        category=doc.get("category", "Frontend / React"),
        tagline=doc["tagline"],
        xp_reward=doc.get("xp_reward", 150),
        estimated_hours=doc.get("estimated_hours", 3),
        tags=doc.get("tags", []),
        completed=doc["id"] in completed_ids,
        best_score=scores.get(doc["id"], 0),
        description=doc["description"],
        instructions=doc.get("instructions", []),
        files=files,
        requirements=doc.get("requirements", []),
    )


def _evaluate_requirement(req: Dict[str, Any], files: Dict[str, str]) -> RequirementEvaluation:
    check_type = req["check_type"]
    target = req.get("target_file")
    pattern = req["pattern"]
    points = req.get("points", 15)

    if target:
        haystack = files.get(target, "")
    else:
        haystack = "\n".join(files.values())

    passed = False
    if check_type == "file_exists":
        passed = pattern in files and len(files[pattern].strip()) > 10
    elif check_type == "contains":
        passed = pattern in haystack
    elif check_type == "regex":
        passed = re.search(pattern, haystack, re.IGNORECASE | re.MULTILINE) is not None
    elif check_type == "min_length":
        try:
            passed = len(haystack.strip()) >= int(pattern)
        except ValueError:
            passed = False

    feedback = (
        f"Verified in {target or 'project files'}."
        if passed
        else f"Missing or incomplete: {req['description']}"
    )

    return RequirementEvaluation(
        requirement_id=req["id"],
        title=req["title"],
        category=req["category"],
        passed=passed,
        points_earned=points if passed else 0,
        points_possible=points,
        feedback=feedback,
    )


async def evaluate_and_submit_project(
    db: Any,
    slug_or_id: str,
    user: Dict[str, Any],
    payload: ProjectSubmitRequest,
) -> ProjectEvaluationResponse:
    user_id = user["id"]
    doc = await db["projects"].find_one(
        {"$or": [{"slug": slug_or_id}, {"id": slug_or_id}]}
    )
    if not doc:
        raise NotFoundException("Project", slug_or_id)

    completed_reqs: List[RequirementEvaluation] = []
    missing_reqs: List[RequirementEvaluation] = []
    score = 0
    max_score = 0

    for req in doc.get("requirements", []):
        ev = _evaluate_requirement(req, payload.files)
        max_score += ev.points_possible
        score += ev.points_earned
        if ev.passed:
            completed_reqs.append(ev)
        else:
            missing_reqs.append(ev)

    percentage = round((score / max_score) * 100) if max_score > 0 else 100
    passed = percentage >= 70

    progress = await db["user_progress"].find_one({"user_id": user_id}) or {
        "user_id": user_id,
        "solved_problem_ids": [],
        "attempted_problem_ids": [],
        "completed_lab_ids": [],
        "completed_project_ids": [],
        "project_scores": {},
        "project_drafts": {},
        "xp": user.get("xp", 0),
        "level": user.get("level", 1),
        "streak_days": user.get("streak_days", 1),
    }

    already_completed = doc["id"] in progress.get("completed_project_ids", [])
    xp_awarded = 0

    project_scores = progress.get("project_scores", {})
    project_scores[doc["id"]] = max(project_scores.get(doc["id"], 0), percentage)

    project_drafts = progress.get("project_drafts", {})
    project_drafts[doc["id"]] = payload.files

    update_set: Dict[str, Any] = {
        "project_scores": project_scores,
        "project_drafts": project_drafts,
        "updated_at": datetime.now(timezone.utc),
    }

    if passed and not already_completed:
        xp_awarded = doc.get("xp_reward", 150)
        new_xp = progress.get("xp", 0) + xp_awarded
        new_level = max(1, (new_xp // 250) + 1)
        update_set["xp"] = new_xp
        update_set["level"] = new_level

        await db["user_progress"].update_one(
            {"user_id": user_id},
            {
                "$addToSet": {"completed_project_ids": doc["id"]},
                "$set": update_set,
            },
            upsert=True,
        )
        await db["users"].update_one(
            {"id": user_id}, {"$set": {"xp": new_xp, "level": new_level}}
        )
        await db["leaderboard_entries"].update_one(
            {"user_id": user_id},
            {"$set": {"xp": new_xp, "level": new_level}},
            upsert=True,
        )
    else:
        await db["user_progress"].update_one(
            {"user_id": user_id}, {"$set": update_set}, upsert=True
        )

    now = datetime.now(timezone.utc)
    eval_record = {
        "id": f"peval_{uuid.uuid4().hex[:10]}",
        "project_id": doc["id"],
        "project_title": doc["title"],
        "user_id": user_id,
        "score": score,
        "max_score": max_score,
        "percentage": percentage,
        "passed": passed,
        "xp_awarded": xp_awarded,
        "submitted_at": now,
    }
    await db["project_tasks"].insert_one(eval_record)

    return ProjectEvaluationResponse(
        id=eval_record["id"],
        project_id=doc["id"],
        project_title=doc["title"],
        score=score,
        max_score=max_score,
        percentage=percentage,
        passed=passed,
        xp_awarded=xp_awarded,
        completed_requirements=completed_reqs,
        missing_requirements=missing_reqs,
        submitted_at=now,
    )
