import hashlib
import hmac
import os
import secrets
from typing import Optional
import jwt
from fastapi import APIRouter, Header, HTTPException, status
from pydantic import BaseModel, Field
from app.db import get_conn

router = APIRouter(prefix="/api/auth", tags=["auth"])
SECRET = os.getenv("JWT_SECRET", "task-secret")


def hash_pw(pw: str) -> str:
    salt = secrets.token_hex(16)
    return f"{salt}${hashlib.pbkdf2_hmac('sha256', pw.encode(), salt.encode(), 40000).hex()}"


def verify_pw(pw: str, stored: str) -> bool:
    salt, dk = stored.split("$", 1)
    return hmac.compare_digest(hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 40000).hex(), dk)


class AuthBody(BaseModel):
    email: str = Field(min_length=3)
    password: str = Field(min_length=6)


def get_current_user(authorization: Optional[str] = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    try:
        p = jwt.decode(authorization[7:], SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    with get_conn() as conn:
        row = conn.execute("SELECT id, email FROM users WHERE id = ?", (int(p["sub"]),)).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="User not found")
    return dict(row)


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(body: AuthBody):
    email = body.email.strip().lower()
    with get_conn() as conn:
        if conn.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
            raise HTTPException(status_code=409, detail="Email exists")
        cur = conn.execute("INSERT INTO users (email, password_hash) VALUES (?, ?)", (email, hash_pw(body.password)))
        return {"id": cur.lastrowid, "email": email}


@router.post("/login")
def login(body: AuthBody):
    email = body.email.strip().lower()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if not row or not verify_pw(body.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = jwt.encode({"sub": str(row["id"]), "email": row["email"]}, SECRET, algorithm="HS256")
    return {"token": token}
