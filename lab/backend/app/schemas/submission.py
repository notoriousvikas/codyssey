from pydantic import BaseModel, Field
from typing import List, Literal, Optional
from datetime import datetime

Verdict = Literal[
    "Accepted",
    "Wrong Answer",
    "Runtime Error",
    "Compilation Error",
    "Time Limit Exceeded",
    "Executed",
]


class TestCaseResult(BaseModel):
    test_case_id: str
    passed: bool
    input: str
    expected_output: str
    actual_output: str
    stderr: Optional[str] = None
    execution_time_ms: float
    is_sample: bool = True


class RunCodeRequest(BaseModel):
    problem_id: str
    language: Literal["python", "javascript", "java", "cpp"]
    code: str = Field(..., min_length=1)
    custom_input: Optional[str] = None


class RunCodeResponse(BaseModel):
    verdict: Verdict
    passed_count: int
    total_count: int
    execution_time_ms: float
    memory_kb: int
    stdout: str = ""
    stderr: str = ""
    compile_error: Optional[str] = None
    results: List[TestCaseResult] = []


class SubmitCodeRequest(BaseModel):
    problem_id: str
    language: Literal["python", "javascript", "java", "cpp"]
    code: str = Field(..., min_length=1)


class SubmissionRecord(BaseModel):
    id: str
    problem_id: str
    problem_title: str
    user_id: str
    language: str
    code: str
    verdict: Verdict
    passed_count: int
    total_count: int
    execution_time_ms: float
    memory_kb: int
    xp_awarded: int = 0
    compile_error: Optional[str] = None
    stderr: Optional[str] = None
    results: List[TestCaseResult] = []
    created_at: datetime
