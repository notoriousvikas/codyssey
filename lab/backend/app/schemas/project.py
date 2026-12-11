from pydantic import BaseModel, Field
from typing import Dict, List, Literal, Optional
from datetime import datetime

ProjectDifficulty = Literal["Beginner", "Intermediate", "Advanced", "Expert"]


class ProjectRequirement(BaseModel):
    id: str
    title: str
    category: Literal[
        "Functional",
        "UI Implementation",
        "Responsiveness",
        "Component Structure",
        "Code Quality",
    ]
    description: str
    # Automated evaluation rule checked against the student's multi-file project
    check_type: Literal["contains", "regex", "file_exists", "min_length"]
    target_file: Optional[str] = None
    pattern: str
    points: int = 15


class ProjectListItem(BaseModel):
    id: str
    slug: str
    title: str
    difficulty: ProjectDifficulty
    category: str = "Frontend / React"
    tagline: str
    xp_reward: int
    estimated_hours: int
    tags: List[str]
    completed: bool = False
    best_score: int = 0


class ProjectDetail(ProjectListItem):
    description: str
    instructions: List[str]
    files: Dict[str, str]
    requirements: List[ProjectRequirement]


class ProjectSubmitRequest(BaseModel):
    files: Dict[str, str] = Field(..., min_length=1)


class RequirementEvaluation(BaseModel):
    requirement_id: str
    title: str
    category: str
    passed: bool
    points_earned: int
    points_possible: int
    feedback: str


class ProjectEvaluationResponse(BaseModel):
    id: str
    project_id: str
    project_title: str
    score: int
    max_score: int
    percentage: int
    passed: bool
    xp_awarded: int
    completed_requirements: List[RequirementEvaluation]
    missing_requirements: List[RequirementEvaluation]
    submitted_at: datetime
