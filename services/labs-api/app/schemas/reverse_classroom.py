from __future__ import annotations

from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


DifficultyLevel = Literal["beginner", "intermediate", "advanced"]
LanguageMode = Literal["en", "hi", "auto"]
InteractionMode = Literal["voice", "text"]
EvaluationConfidence = Literal["high", "medium", "low"]


class CreateSessionRequest(BaseModel):
    subject: str = Field(..., min_length=2, max_length=120)
    topic: str = Field(..., min_length=2, max_length=140)
    title: Optional[str] = Field(default=None, max_length=180)
    difficulty: DifficultyLevel = "intermediate"
    language: LanguageMode = "en"
    interaction_mode: InteractionMode = "voice"
    is_custom_subject: bool = False
    is_custom_topic: bool = False


class TeacherMessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=6000)
    language: Optional[LanguageMode] = None


class UpdateLanguageRequest(BaseModel):
    language: LanguageMode


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=3400)
    language_code: str = "en-IN"


class SubjectCategory(BaseModel):
    id: str
    name: str
    description: str
    topics: List[str]


class AIStudentProfile(BaseModel):
    name: str
    role: str
    personality: str
    avatar_style: str


class ReverseClassroomCatalogResponse(BaseModel):
    subjects: List[SubjectCategory]
    difficulties: List[DifficultyLevel]
    ai_student: AIStudentProfile


# --- Session-Level Evaluation Report Schemas (Validated before MongoDB save) ---


class EvaluationDimension(BaseModel):
    name: str = Field(..., min_length=2)
    weight: int = Field(..., ge=1, le=100)
    score: int = Field(..., ge=0, le=100)
    evidence: str = Field(..., min_length=3)
    feedback: str = Field(..., min_length=3)


class TaughtWellItem(BaseModel):
    concept: str = Field(..., min_length=2)
    evidence: str = Field(..., min_length=3)


class StruggledItem(BaseModel):
    issue: str = Field(..., min_length=2)
    evidence: str = Field(..., min_length=3)


class BestTeachingMoment(BaseModel):
    excerpt: str = Field(..., min_length=3)
    why_effective: str = Field(..., min_length=3)


class NextTopicRecommendation(BaseModel):
    subject: str = Field(..., min_length=2)
    topic: str = Field(..., min_length=2)
    reason: str = Field(..., min_length=3)


class SessionEvaluationReport(BaseModel):
    overall_score: int = Field(..., ge=0, le=100)
    evaluation_confidence: EvaluationConfidence = "medium"
    confidence_note: str = ""
    dimensions: List[EvaluationDimension] = Field(..., min_length=6, max_length=6)
    what_you_taught_well: List[TaughtWellItem] = Field(default_factory=list)
    where_you_struggled: List[StruggledItem] = Field(default_factory=list)
    best_teaching_moment: BestTeachingMoment
    concepts_to_revise: List[str] = Field(default_factory=list)
    ai_student_feedback: str = Field(..., min_length=5)
    next_classroom_recommendation: NextTopicRecommendation
    evaluated_at: Optional[datetime] = None
