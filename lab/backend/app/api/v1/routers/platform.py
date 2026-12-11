from fastapi import APIRouter, Depends
from typing import Any, Dict, List
from app.db.database import get_db
from app.schemas.dashboard import DashboardResponse
from app.schemas.leaderboard import AchievementItem, LeaderboardEntry
from app.services.auth_service import get_current_user_optional
from app.services.dashboard_service import get_dashboard_data

progress_router = APIRouter(prefix="/progress", tags=["Progress & Dashboard"])
leaderboard_router = APIRouter(prefix="/leaderboard", tags=["Leaderboard"])
users_router = APIRouter(prefix="/users", tags=["Users"])
labs_router = APIRouter(prefix="/labs", tags=["Labs"])
projects_router = APIRouter(prefix="/projects", tags=["Projects"])


@progress_router.get("/dashboard", response_model=DashboardResponse)
async def dashboard(
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await get_dashboard_data(db, current_user)


@progress_router.get("/achievements", response_model=List[AchievementItem])
async def achievements(
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    all_ach = await db["achievements"].find({}).to_list(length=50)
    unlocked_docs = await db["user_achievements"].find({"user_id": current_user["id"]}).to_list(length=50)
    unlocked_ids = {u.get("achievement_id") for u in unlocked_docs if u.get("achievement_id")}
    items = []
    for a in all_ach:
        aid = str(a.get("id") or a.get("code") or a.get("_id") or "")
        items.append(
            AchievementItem(
                id=aid,
                title=a.get("title") or a.get("name") or "Achievement",
                description=a.get("description") or "",
                icon=a.get("icon") or "trophy",
                xp_bonus=int(a.get("xp_bonus") or a.get("xp") or 0),
                unlocked=aid in unlocked_ids,
            )
        )
    return items


@leaderboard_router.get("", response_model=List[LeaderboardEntry])
async def get_leaderboard(db: Any = Depends(get_db)):
    docs = (
        await db["leaderboard_entries"]
        .find({})
        .sort("xp", -1)
        .limit(25)
        .to_list(length=25)
    )
    return [
        LeaderboardEntry(
            rank=idx + 1,
            user_id=d["user_id"],
            username=d["username"],
            full_name=d["full_name"],
            avatar_initials=d.get("avatar_initials", d["username"][:2].upper()),
            level=d.get("level", 1),
            xp=d.get("xp", 0),
            problems_solved=d.get("problems_solved", 0),
            streak_days=d.get("streak_days", 1),
        )
        for idx, d in enumerate(docs)
    ]


@users_router.get("/profile")
async def get_profile(current_user: Dict[str, Any] = Depends(get_current_user_optional)):
    return {
        "id": current_user["id"],
        "username": current_user["username"],
        "full_name": current_user["full_name"],
        "xp": current_user.get("xp", 0),
        "level": current_user.get("level", 1),
        "streak_days": current_user.get("streak_days", 1),
    }


@labs_router.get("")
async def list_labs(db: Any = Depends(get_db)):
    return await db["labs"].find({}).to_list(length=100)


@projects_router.get("")
async def list_projects(db: Any = Depends(get_db)):
    return await db["projects"].find({}).to_list(length=100)
