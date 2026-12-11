from pydantic import BaseModel
from typing import List


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: str
    username: str
    full_name: str
    avatar_initials: str
    level: int
    xp: int
    problems_solved: int
    streak_days: int


class AchievementItem(BaseModel):
    id: str
    title: str
    description: str
    icon: str
    xp_bonus: int
    unlocked: bool
