from pydantic import BaseModel, Field
from typing import Any, Dict, List, Literal, Optional
from datetime import datetime

LabCategory = Literal["frontend", "backend", "database", "cs", "aiml"]


class LabTask(BaseModel):
    id: str
    title: str
    check_type: Literal["contains", "regex", "min_length"]
    pattern: str
    points: int = 25


class LabListItem(BaseModel):
    id: str
    slug: str
    title: str
    category: LabCategory
    subcategory: str
    difficulty: str
    objective: str
    xp_reward: int
    completed: bool = False


class LabDetail(LabListItem):
    concept_intro: str
    instructions: List[str]
    starter_code: str
    language: str
    hints: List[str]
    tasks: List[LabTask]
    sample_data: Optional[Dict[str, Any]] = None


class LabSubmitRequest(BaseModel):
    code: str = Field(..., min_length=1)


class LabSubmitResponse(BaseModel):
    lab_id: str
    score: int
    max_score: int
    passed: bool
    xp_awarded: int
    completed_tasks: List[str]
    missing_tasks: List[str]
    submitted_at: datetime


class DatabaseQueryRequest(BaseModel):
    engine: Literal["sql", "mongodb", "redis"]
    query: str = Field(..., min_length=1)


class DatabaseQueryResponse(BaseModel):
    success: bool
    engine: str
    columns: List[str] = []
    rows: List[Dict[str, Any]] = []
    raw_output: str = ""
    execution_time_ms: float = 0.0
    error: Optional[str] = None


class BackendApiTestRequest(BaseModel):
    code: str
    method: Literal["GET", "POST", "PUT", "DELETE"]
    url: str
    headers: Dict[str, str] = {}
    body: Optional[str] = None


class BackendApiTestResponse(BaseModel):
    status_code: int
    headers: Dict[str, str]
    body: str
    response_time_ms: float
