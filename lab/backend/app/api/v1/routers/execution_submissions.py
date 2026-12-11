from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from typing import Any, Dict, List, Literal, Optional
from app.db.database import get_db
from app.schemas.submission import (
    RunCodeRequest,
    RunCodeResponse,
    SubmissionRecord,
    SubmitCodeRequest,
)
from app.services.auth_service import get_current_user_optional
from app.services.sandbox_client import sandbox_client
from app.services.submission_service import list_submissions, run_code, submit_code

execution_router = APIRouter(prefix="/execution", tags=["Execution"])
submissions_router = APIRouter(prefix="/submissions", tags=["Submissions"])


class PlaygroundRunRequest(BaseModel):
    language: Literal["python", "javascript", "java", "cpp"]
    code: str
    stdin: str = ""


@execution_router.post("/playground", response_model=RunCodeResponse)
async def execute_playground(payload: PlaygroundRunRequest):
    resp = await sandbox_client.execute_batch(
        language=payload.language,
        code=payload.code,
        test_cases=[
            {
                "id": "playground",
                "input": payload.stdin,
                "expected_output": "",
                "is_sample": True,
                "is_custom": True,
            }
        ],
        time_limit_ms=4000,
    )
    return RunCodeResponse(**resp)


@execution_router.post("/run", response_model=RunCodeResponse)
async def execute_code(
    payload: RunCodeRequest,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await run_code(db, current_user["id"], payload)


@submissions_router.post("", response_model=SubmissionRecord)
async def create_submission(
    payload: SubmitCodeRequest,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await submit_code(db, current_user, payload)


@submissions_router.get("", response_model=List[SubmissionRecord])
async def get_submissions(
    problem_id: Optional[str] = Query(None),
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await list_submissions(db, current_user["id"], problem_id=problem_id)
