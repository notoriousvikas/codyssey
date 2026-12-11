import hashlib
import hmac
import os
import secrets
from typing import Optional
import jwt
from fastapi import Depends, FastAPI, Header, HTTPException, status
from pydantic import BaseModel, Field

app = FastAPI()
SECRET = os.getenv("JWT_SECRET", "dev-jwt-secret")
_users: list[dict] = []
_seq = 1


def hash_pw(pw: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 50_000).hex()
    return f"{salt}${dk}"


def verify_pw(pw: str, stored: str) -> bool:
    salt, dk = stored.split("$", 1)
    cand = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 50_000).hex()
    return hmac.compare_digest(cand, dk)


class Creds(BaseModel):
    email: str = Field(min_length=3)
    password: str = Field(min_length=6)


def get_current_user(authorization: Optional[str] = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization[7:]
    try:
        payload = jwt.decode(token, SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = next((u for u in _users if u["id"] == payload.get("sub")), None)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


@app.post("/auth/register", status_code=status.HTTP_201_CREATED)
def register(c: Creds):
    global _seq
    email = c.email.strip().lower()
    if any(u["email"] == email for u in _users):
        raise HTTPException(status_code=409, detail="Email exists")
    u = {"id": str(_seq), "email": email, "password_hash": hash_pw(c.password)}
    _seq += 1
    _users.append(u)
    return {"id": u["id"], "email": u["email"]}


@app.post("/auth/login")
def login(c: Creds):
    email = c.email.strip().lower()
    u = next((x for x in _users if x["email"] == email), None)
    if not u or not verify_pw(c.password, u["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = jwt.encode({"sub": u["id"], "email": u["email"]}, SECRET, algorithm="HS256")
    return {"token": token}


@app.get("/auth/me")
def me(user: dict = Depends(get_current_user)):
    return {"id": user["id"], "email": user["email"]}
