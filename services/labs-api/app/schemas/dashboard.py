from pydantic import BaseModel
from typing import List, Optional


class LabCategorySummary(BaseModel):
    id: str
    slug: str
    name: str
    tagline: str
    description: str
    accent_color: str
    total_modules: int
    completed_modules: int
    status: str = "active"  # active | coming_soon
    route: str


class LearningPathSummary(BaseModel):
    id: str
    title: str
    subtitle: str
    category: str
    progress_percent: int
    completed_steps: int
    total_steps: int
    estimated_hours: int
    next_item_title: str
    next_item_route: str


class RecentAttemptItem(BaseModel):
    problem_id: str
    slug: str
    title: str
    difficulty: str
    verdict: str
    language: str
    attempted_at: str


class RecommendedChallengeItem(BaseModel):
    id: str
    slug: str
    title: str
    difficulty: str
    topics: List[str]
    xp_reward: int
    reason: str


class ContinueLearningItem(BaseModel):
    title: str
    category: str
    subtitle: str
    progress_percent: int
    route: str


class StudentStats(BaseModel):
    overall_progress_percent: int
    current_streak_days: int
    problems_solved: int
    total_problems: int
    projects_completed: int
    total_projects: int
    lab_completion_percent: int
    xp: int
    level: int
    next_level_xp: int


class DashboardResponse(BaseModel):
    student_name: str
    username: str
    avatar_initials: str
    stats: StudentStats
    continue_learning: ContinueLearningItem
    recommended_challenges: List[RecommendedChallengeItem]
    recently_attempted: List[RecentAttemptItem]
    learning_paths: List[LearningPathSummary]
    lab_categories: List[LabCategorySummary]
