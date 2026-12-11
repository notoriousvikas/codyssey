"""Pydantic schemas for the Codyss(e)y AI Mentor."""
from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class LanguageUsage(BaseModel):
    language: str
    submissions: int
    accepted: int
    accuracy_percent: float


class TopicPerformance(BaseModel):
    topic: str
    attempts: int
    solved: int
    failed: int
    accuracy_percent: float


class AchievementSummary(BaseModel):
    id: str
    title: str
    description: str
    icon: str
    xp_bonus: int
    unlocked_at: Optional[str] = None


class StudentActivitySnapshot(BaseModel):
    user_id: str
    username: str
    full_name: str
    level: int
    xp: int
    streak_days: int
    completed_labs: int
    total_labs: int
    incomplete_lab_titles: List[str] = Field(default_factory=list)
    problems_solved: int
    total_problems: int
    total_submissions: int
    accepted_submissions: int
    failed_submissions: int
    accuracy_percent: float
    total_time_spent_seconds: int
    avg_solve_time_seconds: int
    languages_used: List[LanguageUsage] = Field(default_factory=list)
    topic_performance: List[TopicPerformance] = Field(default_factory=list)
    projects_completed: int
    total_projects: int
    in_progress_projects: List[str] = Field(default_factory=list)
    debug_attempts: int = 0
    debug_solved: int = 0
    debug_weak_categories: List[str] = Field(default_factory=list)
    devlab_attempts: int = 0
    devlab_passed: int = 0
    reverse_classroom_sessions: int = 0
    reverse_classroom_avg_score: float = 0.0
    active_days_last_7: int = 0
    submissions_last_7_days: int = 0
    solved_last_7_days: int = 0
    recent_achievements: List[AchievementSummary] = Field(default_factory=list)


class StrengthWeaknessItem(BaseModel):
    title: str
    kind: Literal["strength", "weakness"]
    evidence: str
    metric_label: str
    score_percent: float


class MentorInsight(BaseModel):
    id: str
    title: str
    detail: str
    category: Literal["progress", "weakness", "practice", "speed", "consistency", "project"]
    sentiment: Literal["positive", "warning", "neutral"]
    evidence: str


class MentorRecommendation(BaseModel):
    id: str
    title: str
    category: Literal["lab", "challenge", "project", "concept", "career"]
    why_recommended: str
    action_label: str
    route: str
    target_id: Optional[str] = None
    priority: Literal["high", "medium", "low"] = "medium"


class MentorOverviewResponse(BaseModel):
    greeting: str
    mentor_summary: str
    ai_powered: bool
    career_goal: str
    snapshot: StudentActivitySnapshot
    strengths: List[StrengthWeaknessItem] = Field(default_factory=list)
    weaknesses: List[StrengthWeaknessItem] = Field(default_factory=list)
    insights: List[MentorInsight] = Field(default_factory=list)
    recommendations: List[MentorRecommendation] = Field(default_factory=list)


class RoadmapStep(BaseModel):
    id: str
    phase: int
    title: str
    category: Literal["strength", "fundamental", "technology", "lab", "challenge", "project"]
    description: str
    why: str
    status: Literal["completed", "in_progress", "upcoming"]
    route: Optional[str] = None
    target_label: Optional[str] = None


class LearningRoadmap(BaseModel):
    user_id: str
    career_goal: str
    summary: str
    ai_powered: bool
    progress_percent: int
    current_strengths: List[str] = Field(default_factory=list)
    missing_fundamentals: List[str] = Field(default_factory=list)
    next_technologies: List[str] = Field(default_factory=list)
    steps: List[RoadmapStep] = Field(default_factory=list)
    updated_at: str


class RoadmapGoalRequest(BaseModel):
    career_goal: str = Field(..., min_length=2, max_length=120)


class WeeklyProgressReport(BaseModel):
    user_id: str
    period_label: str
    ai_powered: bool
    headline: str
    consistency_score: int
    active_days: int
    challenges_completed: int
    submissions_count: int
    accuracy_percent: float
    skills_improved: List[str] = Field(default_factory=list)
    weak_areas: List[str] = Field(default_factory=list)
    achievements: List[AchievementSummary] = Field(default_factory=list)
    areas_requiring_attention: List[str] = Field(default_factory=list)
    next_week_goals: List[str] = Field(default_factory=list)
    narrative: str


class MentorChatMessage(BaseModel):
    id: str
    role: Literal["user", "mentor"]
    content: str
    created_at: str
    suggested_routes: List[MentorRecommendation] = Field(default_factory=list)


class MentorChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)


class MentorChatHistoryResponse(BaseModel):
    user_id: str
    messages: List[MentorChatMessage] = Field(default_factory=list)


class MentorChatResponse(BaseModel):
    user_message: MentorChatMessage
    mentor_message: MentorChatMessage
    ai_powered: bool
