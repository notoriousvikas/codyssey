from fastapi import APIRouter, Depends
from typing import Any, Dict
from app.db.database import get_db
from app.schemas.auth import TokenResponse, UserLogin, UserPublic, UserRegister
from app.services.auth_service import (
    _to_user_public,
    get_current_user_optional,
    login_user,
    register_user,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse)
async def register(payload: UserRegister, db: Any = Depends(get_db)):
    return await register_user(db, payload)


@router.post("/login", response_model=TokenResponse)
async def login(payload: UserLogin, db: Any = Depends(get_db)):
    return await login_user(db, payload)


@router.get("/me", response_model=UserPublic)
async def me(current_user: Dict[str, Any] = Depends(get_current_user_optional)):
    return _to_user_public(current_user)
