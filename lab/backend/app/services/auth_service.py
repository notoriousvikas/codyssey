from datetime import datetime, timezone
from typing import Any, Dict, Optional
import uuid
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.core.exceptions import ConflictException, UnauthorizedException
from app.core.security import (
    create_access_token,
    decode_access_token,
    get_password_hash,
    verify_password,
)
from app.db.database import get_db
from app.schemas.auth import TokenResponse, UserLogin, UserPublic, UserRegister

bearer_scheme = HTTPBearer(auto_error=False)


def _to_user_public(doc: Dict[str, Any]) -> UserPublic:
    return UserPublic(
        id=doc["id"],
        username=doc["username"],
        email=doc["email"],
        full_name=doc["full_name"],
        avatar_initials=doc.get("avatar_initials", doc["full_name"][:2].upper()),
        role=doc.get("role", "student"),
        level=doc.get("level", 1),
        xp=doc.get("xp", 0),
        streak_days=doc.get("streak_days", 0),
        created_at=doc["created_at"],
    )


async def register_user(db: Any, payload: UserRegister) -> TokenResponse:
    existing_email = await db["users"].find_one({"email": payload.email.lower()})
    if existing_email:
        raise ConflictException("An account with this email already exists")
    existing_username = await db["users"].find_one({"username": payload.username})
    if existing_username:
        raise ConflictException("This username is already taken")

    user_id = f"usr_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    initials = "".join(part[0].upper() for part in payload.full_name.split()[:2]) or "ST"
    user_doc = {
        "id": user_id,
        "username": payload.username,
        "email": payload.email.lower(),
        "full_name": payload.full_name,
        "avatar_initials": initials,
        "password_hash": get_password_hash(payload.password),
        "role": "student",
        "level": 1,
        "xp": 0,
        "streak_days": 1,
        "created_at": now,
    }
    await db["users"].insert_one(user_doc)
    await db["user_progress"].insert_one(
        {
            "user_id": user_id,
            "solved_problem_ids": [],
            "attempted_problem_ids": [],
            "completed_lab_ids": [],
            "completed_project_ids": [],
            "xp": 0,
            "level": 1,
            "streak_days": 1,
            "updated_at": now,
        }
    )
    await db["leaderboard_entries"].insert_one(
        {
            "user_id": user_id,
            "username": payload.username,
            "full_name": payload.full_name,
            "avatar_initials": initials,
            "level": 1,
            "xp": 0,
            "problems_solved": 0,
            "streak_days": 1,
        }
    )

    token = create_access_token(user_id)
    return TokenResponse(access_token=token, user=_to_user_public(user_doc))


async def login_user(db: Any, payload: UserLogin) -> TokenResponse:
    user_doc = await db["users"].find_one({"email": payload.email.lower()})
    if not user_doc or not verify_password(payload.password, user_doc["password_hash"]):
        raise UnauthorizedException("Invalid email or password")

    token = create_access_token(user_doc["id"])
    return TokenResponse(access_token=token, user=_to_user_public(user_doc))


async def get_current_user_optional(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Dict[str, Any]:
    db = get_db()
    if credentials and credentials.credentials:
        user_id = decode_access_token(credentials.credentials)
        if user_id:
            user_doc = await db["users"].find_one({"id": user_id})
            if user_doc:
                return user_doc
        raise UnauthorizedException("Invalid or expired authentication token")

    # Default seeded student session for immediate exploration when no token is provided
    default_user = await db["users"].find_one({"id": "usr_student_01"})
    if default_user:
        return default_user
    raise UnauthorizedException("No active student session found")
