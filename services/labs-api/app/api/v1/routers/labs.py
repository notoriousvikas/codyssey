from fastapi import APIRouter, Depends, Query
from typing import Any, Dict, List, Optional
from app.db.database import get_db
from app.schemas.lab import (
    BackendApiTestRequest,
    BackendApiTestResponse,
    DatabaseQueryRequest,
    DatabaseQueryResponse,
    LabDetail,
    LabListItem,
    LabSubmitRequest,
    LabSubmitResponse,
)
from app.services.auth_service import get_current_user_optional
from app.services.lab_service import (
    execute_database_query,
    get_lab_detail,
    list_labs,
    submit_lab,
    test_backend_endpoint,
)

router = APIRouter(prefix="/labs", tags=["Labs"])


@router.get("", response_model=List[LabListItem])
async def get_labs(
    category: Optional[str] = Query(None),
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await list_labs(db=db, user_id=current_user["id"], category=category)


@router.post("/database/query", response_model=DatabaseQueryResponse)
async def run_database_query(payload: DatabaseQueryRequest):
    return execute_database_query(payload)


@router.post("/backend/request", response_model=BackendApiTestResponse)
async def run_backend_request(payload: BackendApiTestRequest):
    return test_backend_endpoint(payload)


@router.get("/{slug_or_id}", response_model=LabDetail)
async def get_lab(
    slug_or_id: str,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await get_lab_detail(db=db, slug_or_id=slug_or_id, user_id=current_user["id"])


@router.post("/{slug_or_id}/submit", response_model=LabSubmitResponse)
async def submit_lab_solution(
    slug_or_id: str,
    payload: LabSubmitRequest,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await submit_lab(
        db=db, slug_or_id=slug_or_id, user=current_user, payload=payload
    )
