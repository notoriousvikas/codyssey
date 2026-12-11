from pydantic import BaseModel, Field
from typing import Dict, List, Literal, Optional
from datetime import datetime

Difficulty = Literal["Easy", "Medium", "Hard"]
SupportedLanguage = Literal["python", "javascript", "java", "cpp"]
ProblemStatus = Literal["solved", "attempted", "unsolved"]


class ProblemExample(BaseModel):
    input: str
    output: str
    explanation: Optional[str] = None


class TestCasePublic(BaseModel):
    id: str
    input: str
    expected_output: str
    is_sample: bool = True


class DiscussionPost(BaseModel):
    id: str
    author: str
    title: str
    content: str
    upvotes: int = 0
    created_at: datetime


class DiscussionCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=120)
    content: str = Field(..., min_length=5, max_length=4000)


class ProblemListItem(BaseModel):
    id: str
    number: int
    slug: str
    title: str
    difficulty: Difficulty
    topics: List[str]
    supported_languages: List[SupportedLanguage]
    acceptance_rate: float
    xp_reward: int
    is_daily_challenge: bool = False
    status: ProblemStatus = "unsolved"
    bookmarked: bool = False


class ProblemDetail(ProblemListItem):
    statement: str
    examples: List[ProblemExample]
    constraints: List[str]
    hints: List[str]
    editorial: str
    starter_code: Dict[str, str]
    sample_test_cases: List[TestCasePublic]
    discussions: List[DiscussionPost] = []
