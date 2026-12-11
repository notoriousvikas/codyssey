"""FastAPI router for AI-Powered Adaptive Debugging (/api/v1/debugging/*)."""
from __future__ import annotations

import time
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, Query, Request

from app.core.exceptions import NotFoundException
from app.db.database import get_db
from app.debugging import (
    evaluator,
    generator,
    mentor_service,
    profile_service,
    store,
    submission_service,
)
from app.debugging.taxonomy import TECHNOLOGIES
from app.devlabs import service as devlabs_service
from app.schemas.debugging import (
    ExplainErrorRequest,
    GenerateAdaptiveChallengeRequest,
    ProgressiveHintRequest,
    RunDebugCodeRequest,
    SaveDebugWorkspaceRequest,
    SubmitDebugSolutionRequest,
)
from app.services.auth_service import get_current_user_optional

router = APIRouter(prefix="/debugging", tags=["Adaptive Debugging"])


async def _require_challenge(db: Any, challenge_id: str) -> Dict[str, Any]:
    ch = await store.get_challenge(db, challenge_id)
    if not ch:
        raise NotFoundException("Debugging challenge", challenge_id)
    return ch


@router.get("/technologies")
async def get_debugging_technologies():
    return list(TECHNOLOGIES.values())


@router.get("/challenges")
async def list_debugging_challenges(
    technology: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    student_id = user["id"]
    challenges = await store.list_challenges(db, technology=technology, difficulty=difficulty)
    profile = await profile_service.get_profile(db, student_id)
    solved_set = set(profile.get("solved_challenge_ids") or [])
    attempts_map = profile.get("attempts_per_challenge") or {}
    weak_concepts = {c["concept"] for c in (profile.get("weak_concepts") or [])[:3]}

    items = []
    for ch in challenges:
        cid = ch["id"]
        attempts = attempts_map.get(cid, 0)
        status = "solved" if cid in solved_set else ("in_progress" if attempts > 0 else "not_started")
        items.append(
            {
                **store.public_challenge_summary(ch),
                "status": status,
                "attempts": attempts,
                "targets_weak_area": ch.get("learning_concept") in weak_concepts,
            }
        )
    return {"items": items, "total": len(items)}


@router.get("/challenges/{challenge_id}")
async def get_debugging_challenge_workspace(
    challenge_id: str,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    student_id = user["id"]
    ch = await _require_challenge(db, challenge_id)
    ws = await store.get_workspace(db, student_id, challenge_id)
    files = dict(ws["files"]) if ws and ws.get("files") else dict(ch["starter_files"])

    subs = (
        await db["debug_submissions"]
        .find({"student_id": student_id, "challenge_id": challenge_id})
        .sort("timestamp", -1)
        .to_list(length=50)
    )
    solved = any(s.get("solved") for s in subs)
    attempts = len(subs)
    profile = await profile_service.get_profile(db, student_id)

    tech_meta = TECHNOLOGIES[ch["technology"]]
    challenge_history = await submission_service.list_challenge_submissions(
        db, student_id, challenge_id, limit=20
    )
    payload: Dict[str, Any] = {
        **store.public_challenge_summary(ch),
        "tech_label": tech_meta["label"],
        "monaco_language": tech_meta["monaco_language"],
        "runtime": tech_meta["runtime"],
        "files": files,
        "has_saved_workspace": bool(ws),
        "status": "solved" if solved else ("in_progress" if attempts > 0 else "not_started"),
        "attempts": attempts,
        "hint_level": int(ws.get("hint_level", 0)) if ws else 0,
        "hints_given": (ws.get("hints_given") or []) if ws else [],
        "can_review_solution": solved or attempts >= 3,
        "previous_mistakes": (profile.get("repeated_mistakes") or [])[:5],
        "submission_history": challenge_history,
    }
    # Only include reference solution & bug explanations if already solved or explicitly reviewed
    if solved or (ws and ws.get("revealed_review")):
        payload["solution_files"] = ch.get("solution_files", {})
        payload["bug_explanations"] = ch.get("bug_explanations", [])
    return payload


@router.get("/challenges/{challenge_id}/submissions")
async def get_challenge_submission_history(
    challenge_id: str,
    limit: int = Query(default=20, ge=1, le=50),
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    await _require_challenge(db, challenge_id)
    items = await submission_service.list_challenge_submissions(
        db, user["id"], challenge_id, limit=limit
    )
    return {"items": items, "total": len(items)}


@router.put("/challenges/{challenge_id}/workspace")
async def save_debugging_workspace(
    challenge_id: str,
    body: SaveDebugWorkspaceRequest,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    await _require_challenge(db, challenge_id)
    cleaned = evaluator.clean_files(body.files)
    await store.save_workspace(db, user["id"], challenge_id, cleaned)
    return {"saved": True}


@router.post("/challenges/{challenge_id}/reset")
async def reset_debugging_workspace(
    challenge_id: str,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    ch = await _require_challenge(db, challenge_id)
    files = await store.reset_workspace(db, user["id"], challenge_id, ch["starter_files"])
    return {"files": files}


@router.post("/challenges/{challenge_id}/run")
async def run_debugging_code(
    challenge_id: str,
    body: RunDebugCodeRequest,
    request: Request,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    t0 = time.perf_counter()
    correlation_id = request.headers.get("x-correlation-id") or f"cid_{uuid.uuid4().hex[:12]}"
    ch = await _require_challenge(db, challenge_id)
    cleaned = evaluator.clean_files(body.files)
    await store.save_workspace(db, user["id"], challenge_id, cleaned)
    res = await evaluator.run_challenge_code(ch, cleaned, user["id"], requests=body.requests)
    await submission_service.log_api_event(
        db,
        endpoint=f"/api/v1/debugging/challenges/{challenge_id}/run",
        method="POST",
        status_code=200,
        duration_ms=(time.perf_counter() - t0) * 1000,
        correlation_id=correlation_id,
        technology=ch["technology"],
        challenge_id=challenge_id,
        action="run",
    )
    return {**res, "correlation_id": correlation_id}


@router.post("/challenges/{challenge_id}/submit")
async def submit_debugging_solution(
    challenge_id: str,
    body: SubmitDebugSolutionRequest,
    request: Request,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    t0 = time.perf_counter()
    correlation_id = request.headers.get("x-correlation-id") or f"cid_{uuid.uuid4().hex[:12]}"
    student_id = user["id"]
    ch = await _require_challenge(db, challenge_id)
    cleaned = evaluator.clean_files(body.files)
    await store.save_workspace(db, student_id, challenge_id, cleaned)

    # Check if student already solved this challenge before this submission
    prior_solved = await db["debug_submissions"].find_one(
        {"student_id": student_id, "challenge_id": challenge_id, "solved": True}
    )

    # Anti-cheat: reject unchanged starter code from being marked solved or awarding XP
    unchanged = evaluator.is_unchanged_from_starter(ch["starter_files"], cleaned)
    if unchanged:
        eval_result = {
            "status": "failed",
            "all_passed": False,
            "passed": 0,
            "total": 1,
            "tests": [
                {
                    "file": "validation",
                    "name": "Code modified from buggy starter",
                    "passed": False,
                    "message": "Edit the buggy code before submitting. Unchanged starter code cannot earn XP.",
                }
            ],
            "failed_tests": [
                {
                    "file": "validation",
                    "name": "Code modified from buggy starter",
                    "message": "Edit the buggy code before submitting.",
                }
            ],
            "output": "Submission rejected: code is identical to the original buggy starter files.",
            "duration_ms": 0,
            "provider": "validation",
            "isolation": "pre-check",
        }
    else:
        eval_result = await evaluator.evaluate_challenge_submission(ch, cleaned, student_id)

    sub_doc = await profile_service.record_submission(
        db,
        student_id,
        ch,
        cleaned,
        eval_result,
        unchanged=unchanged,
        correlation_id=correlation_id,
    )

    xp_awarded = 0
    ws = await store.get_workspace(db, student_id, challenge_id)
    if sub_doc["solved"] and not prior_solved:
        base_xp = int(ch.get("xp", 50))
        xp_awarded = base_xp // 2 if (ws and ws.get("revealed_review")) else base_xp
        await devlabs_service.award_xp(db, user, xp_awarded, f"debug:{challenge_id}")

    await submission_service.log_api_event(
        db,
        endpoint=f"/api/v1/debugging/challenges/{challenge_id}/submit",
        method="POST",
        status_code=200,
        duration_ms=(time.perf_counter() - t0) * 1000,
        correlation_id=correlation_id,
        technology=ch["technology"],
        challenge_id=challenge_id,
        action="submit",
    )

    resp: Dict[str, Any] = {
        "submission_id": sub_doc["id"],
        "correlation_id": correlation_id,
        "challenge_version": sub_doc.get("challenge_version", "1.0.0"),
        "attempt_number": sub_doc["attempt_number"],
        "solved": sub_doc["solved"],
        "unchanged": unchanged,
        "status": eval_result["status"],
        "passed": eval_result["passed"],
        "total": eval_result["total"],
        "tests": eval_result["tests"],
        "passed_test_cases": sub_doc.get("passed_test_cases", []),
        "failed_tests": eval_result["failed_tests"],
        "compiler_errors": sub_doc.get("compiler_errors", []),
        "runtime_errors": sub_doc.get("runtime_errors", []),
        "output": eval_result["output"],
        "duration_ms": eval_result["duration_ms"],
        "provider": eval_result["provider"],
        "isolation": eval_result["isolation"],
        "mistake_category": sub_doc["mistake_category"],
        "concept_involved": sub_doc["concept_involved"],
        "detected_mistakes": sub_doc.get("detected_mistakes", []),
        "fixed_bugs": sub_doc.get("fixed_bugs", []),
        "unresolved_bugs": sub_doc.get("unresolved_bugs", []),
        "student_improved": sub_doc.get("student_improved", False),
        "improvement_summary": sub_doc.get("improvement_summary", ""),
        "diff_summary": sub_doc.get("diff_summary", {}),
        "xp_awarded": xp_awarded,
        "can_review_solution": sub_doc["solved"] or sub_doc["attempt_number"] >= 3,
    }
    if sub_doc["solved"]:
        resp["solution_files"] = ch.get("solution_files", {})
        resp["bug_explanations"] = ch.get("bug_explanations", [])
    return resp


@router.post("/challenges/{challenge_id}/hint")
async def request_progressive_hint(
    challenge_id: str,
    body: ProgressiveHintRequest,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    ch = await _require_challenge(db, challenge_id)
    cleaned = evaluator.clean_files(body.files)
    return await mentor_service.get_progressive_hint(
        db,
        user["id"],
        ch,
        cleaned,
        requested_level=body.level,
        last_error=body.last_error,
    )


@router.post("/challenges/{challenge_id}/explain-error")
async def explain_debugging_error(
    challenge_id: str,
    body: ExplainErrorRequest,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    ch = await _require_challenge(db, challenge_id)
    cleaned = evaluator.clean_files(body.files)
    return await mentor_service.explain_error(
        db,
        user["id"],
        ch,
        error_output=body.error_output,
        failed_tests=body.failed_tests,
        submitted_files=cleaned,
    )


@router.post("/challenges/{challenge_id}/review")
async def unlock_learning_review(
    challenge_id: str,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    ch = await _require_challenge(db, challenge_id)
    return await mentor_service.get_learning_review(db, user["id"], ch)


@router.post("/challenges/generate")
async def generate_adaptive_debugging_challenge(
    body: GenerateAdaptiveChallengeRequest,
    request: Request,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    t0 = time.perf_counter()
    correlation_id = request.headers.get("x-correlation-id") or f"cid_{uuid.uuid4().hex[:12]}"
    res = await generator.generate_adaptive_challenge(
        db,
        user["id"],
        body.technology,
        topic=body.topic,
        difficulty=body.difficulty,
        focus_concept=body.focus_concept,
        force_new=body.force_new,
    )
    await submission_service.log_api_event(
        db,
        endpoint="/api/v1/debugging/challenges/generate",
        method="POST",
        status_code=200,
        duration_ms=(time.perf_counter() - t0) * 1000,
        correlation_id=correlation_id,
        technology=body.technology,
        challenge_id=(res.get("challenge") or {}).get("id"),
        action="generate",
    )
    return {**res, "correlation_id": correlation_id}


@router.get("/intelligence")
async def get_debugging_intelligence(
    technology: Optional[str] = Query(default=None),
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await profile_service.build_intelligence_dashboard(
        db, user["id"], technology=technology
    )


@router.get("/history")
async def get_debugging_history(
    limit: int = Query(default=20, ge=1, le=100),
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    subs = (
        await db["debug_submissions"]
        .find({"student_id": user["id"]})
        .sort("timestamp", -1)
        .limit(limit)
        .to_list(length=limit)
    )
    items = []
    for s in subs:
        ts = s.get("timestamp")
        items.append(
            {
                "id": s["id"],
                "challenge_id": s["challenge_id"],
                "challenge_title": s.get("challenge_title", s["challenge_id"]),
                "technology": s["technology"],
                "difficulty": s.get("difficulty", "beginner"),
                "attempt_number": s["attempt_number"],
                "solved": s["solved"],
                "passed_count": s.get("passed_count", 0),
                "total_tests": s.get("total_tests", 0),
                "mistake_category": s["mistake_category"],
                "concept_involved": s["concept_involved"],
                "timestamp": ts.isoformat() if hasattr(ts, "isoformat") else str(ts),
            }
        )
    return {"items": items, "total": len(items)}
