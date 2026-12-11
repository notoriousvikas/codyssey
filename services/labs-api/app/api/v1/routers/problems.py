from fastapi import APIRouter, Depends, Query
from typing import Any, Dict, Optional
from app.db.database import get_db
from app.schemas.common import PaginatedResponse
from app.schemas.problem import (
    DiscussionCreate,
    DiscussionPost,
    ProblemDetail,
    ProblemListItem,
)
from app.services.auth_service import get_current_user_optional
from app.services.problem_service import (
    add_discussion,
    get_problem_detail,
    list_problems,
    toggle_bookmark,
)

router = APIRouter(prefix="/problems", tags=["Coding Arena"])


@router.get("", response_model=PaginatedResponse[ProblemListItem])
async def get_problems(
    search: Optional[str] = Query(None),
    difficulty: Optional[str] = Query(None),
    language: Optional[str] = Query(None),
    topic: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    bookmarked_only: bool = Query(False),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await list_problems(
        db=db,
        user_id=current_user["id"],
        search=search,
        difficulty=difficulty,
        language=language,
        topic=topic,
        status=status,
        bookmarked_only=bookmarked_only,
        page=page,
        page_size=page_size,
    )


@router.get("/{slug_or_id}", response_model=ProblemDetail)
async def get_problem(
    slug_or_id: str,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await get_problem_detail(db, slug_or_id, current_user["id"])


@router.post("/{problem_id}/bookmark")
async def bookmark_problem(
    problem_id: str,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    bookmarked = await toggle_bookmark(db, problem_id, current_user["id"])
    return {"problem_id": problem_id, "bookmarked": bookmarked}


@router.post("/{problem_id}/discussions", response_model=DiscussionPost)
async def post_discussion(
    problem_id: str,
    payload: DiscussionCreate,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await add_discussion(db, problem_id, current_user, payload)
