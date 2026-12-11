from fastapi import APIRouter, Depends, Query
from typing import Any, Dict, List, Optional
from app.db.database import get_db
from app.schemas.project import (
    ProjectDetail,
    ProjectEvaluationResponse,
    ProjectListItem,
    ProjectSubmitRequest,
)
from app.services.auth_service import get_current_user_optional
from app.services.project_service import (
    evaluate_and_submit_project,
    get_project_detail,
    list_projects,
)

router = APIRouter(prefix="/projects", tags=["Project Studio"])


@router.get("", response_model=List[ProjectListItem])
async def get_projects(
    difficulty: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await list_projects(
        db=db, user_id=current_user["id"], difficulty=difficulty, search=search
    )


@router.get("/{slug_or_id}", response_model=ProjectDetail)
async def get_project(
    slug_or_id: str,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await get_project_detail(db=db, slug_or_id=slug_or_id, user_id=current_user["id"])


@router.post("/{slug_or_id}/submit", response_model=ProjectEvaluationResponse)
async def submit_project(
    slug_or_id: str,
    payload: ProjectSubmitRequest,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await evaluate_and_submit_project(
        db=db, slug_or_id=slug_or_id, user=current_user, payload=payload
    )
