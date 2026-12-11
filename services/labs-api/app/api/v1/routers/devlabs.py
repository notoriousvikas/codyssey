"""API routes for the redesigned Developer Labs (/api/v1/devlabs/*)."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field

from app.db.database import get_db
from app.devlabs import mongo_lab, service
from app.services.auth_service import get_current_user_optional

router = APIRouter(prefix="/devlabs", tags=["Developer Labs"])


class SaveWorkspaceBody(BaseModel):
    files: Dict[str, str]


class RunWorkspaceBody(BaseModel):
    files: Dict[str, str]
    mode: Literal["run", "request"] = "run"
    requests: List[Dict[str, Any]] = []
    stdin: str = ""


class TestWorkspaceBody(BaseModel):
    files: Dict[str, str]
    milestone_id: Optional[str] = None


class TimePingBody(BaseModel):
    seconds: int = Field(ge=1, le=120)


class MongoQueryBody(BaseModel):
    query: str = Field(..., min_length=1)


class MongoChallengeSubmitBody(BaseModel):
    query: str = Field(..., min_length=1)


@router.get("/dashboard")
async def get_devlabs_dashboard(
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await service.dashboard(db, user)


@router.get("/technologies")
async def get_technologies(category: Optional[str] = Query(None)):
    return service.list_techs(category)


@router.get("/technologies/{tech_id}")
async def get_technology_detail(
    tech_id: str,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await service.tech_detail(db, user, tech_id)


@router.post("/technologies/{tech_id}/lessons/{module_id}/visit")
async def visit_lesson(
    tech_id: str,
    module_id: str,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    await service.mark_lesson_visited(db, user, tech_id, module_id)
    return {"ok": True}


@router.get("/workspace/{tech_id}/{kind}/{item_id}")
async def get_workspace(
    tech_id: str,
    kind: Literal["exercise", "project"],
    item_id: str,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await service.item_detail(db, user, tech_id, kind, item_id)


@router.put("/workspace/{tech_id}/{kind}/{item_id}")
async def put_workspace(
    tech_id: str,
    kind: Literal["exercise", "project"],
    item_id: str,
    body: SaveWorkspaceBody,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    await service.save_workspace(db, user, tech_id, kind, item_id, body.files)
    return {"saved": True}


@router.post("/workspace/{tech_id}/{kind}/{item_id}/reset")
async def post_reset_workspace(
    tech_id: str,
    kind: Literal["exercise", "project"],
    item_id: str,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    files = await service.reset_workspace(db, user, tech_id, kind, item_id)
    return {"files": files}


@router.post("/workspace/{tech_id}/{kind}/{item_id}/time")
async def post_time(
    tech_id: str,
    kind: Literal["exercise", "project"],
    item_id: str,
    body: TimePingBody,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    await service.add_time(db, user, tech_id, kind, item_id, body.seconds)
    return {"ok": True}


@router.post("/workspace/{tech_id}/{kind}/{item_id}/run")
async def post_run_workspace(
    tech_id: str,
    kind: Literal["exercise", "project"],
    item_id: str,
    body: RunWorkspaceBody,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await service.run_workspace(
        db, user, tech_id, kind, item_id, body.files, body.mode, body.requests, body.stdin
    )


@router.post("/workspace/{tech_id}/{kind}/{item_id}/test")
async def post_test_workspace(
    tech_id: str,
    kind: Literal["exercise", "project"],
    item_id: str,
    body: TestWorkspaceBody,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    if kind == "exercise":
        return await service.test_exercise(db, user, tech_id, item_id, body.files)
    return await service.test_milestone(db, user, tech_id, item_id, body.files, body.milestone_id)


@router.post("/workspace/{tech_id}/exercise/{item_id}/reveal")
async def post_reveal_solution(
    tech_id: str,
    item_id: str,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await service.reveal_solution(db, user, tech_id, item_id)


# --------------------------------------------------------------------------- Database Lab
@router.get("/database/overview")
async def get_database_overview(
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    uid = user["id"]
    prog = await service._all_progress(db, uid)
    challenges = []
    for ch in mongo_lab.public_challenges():
        k = f"db:challenge:{ch['id']}"
        p = prog.get(k, {})
        challenges.append({**ch, "status": p.get("status", "not_started"), "attempts": p.get("attempts", 0)})
    try:
        collections = await mongo_lab.list_collections(uid)
        db_online = True
        db_error = None
    except Exception as exc:
        collections = []
        db_online = False
        db_error = str(exc)
    return {
        "db_online": db_online,
        "db_error": db_error,
        "collections": collections,
        "challenges": challenges,
    }


@router.post("/database/query")
async def post_database_query(
    body: MongoQueryBody,
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await mongo_lab.execute(user["id"], body.query)


@router.post("/database/reset")
async def post_database_reset(
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    counts = await mongo_lab.reset_dataset(user["id"])
    collections = await mongo_lab.list_collections(user["id"])
    return {"reset": True, "counts": counts, "collections": collections}


@router.post("/database/challenges/{challenge_id}/submit")
async def post_database_challenge_submit(
    challenge_id: str,
    body: MongoChallengeSubmitBody,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    uid = user["id"]
    res = await mongo_lab.grade_challenge(uid, challenge_id, body.query)
    key = f"db:challenge:{challenge_id}"
    prog = await service._get_item_progress(db, uid, key)
    first = res["passed"] and prog.get("status") != "completed"
    prog.update(kind="db", tech="mongodb", attempts=prog.get("attempts", 0) + 1)
    xp = 0
    if first:
        xp = res["xp"]
        prog.update(status="completed", completed_at=service._now(), xp_awarded=xp, best_passed=1, total=1)
        await service.award_xp(db, user, xp, f"db:{challenge_id}")
    elif prog.get("status") != "completed":
        prog["status"] = "in_progress"
    await service._save_item_progress(db, prog)
    unlocked = await service._check_achievements(db, user) if first else []
    return {**res, "xp_awarded": xp, "achievements": unlocked, "status": prog["status"], "attempts": prog["attempts"]}
