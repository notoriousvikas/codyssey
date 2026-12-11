import os
import time
from typing import Optional
from fastapi import Depends, FastAPI, Header, HTTPException, Request

app = FastAPI()


@app.middleware("http")
async def timing_middleware(request: Request, call_next):
    t0 = time.perf_counter()
    resp = await call_next(request)
    resp.headers["X-Process-Time-Ms"] = f"{(time.perf_counter() - t0) * 1000:.2f}"
    return resp


def require_api_key(x_api_key: Optional[str] = Header(default=None)):
    expected = os.getenv("API_KEY", "fastapi-secret")
    if not x_api_key:
        raise HTTPException(status_code=401, detail="API key required")
    if x_api_key != expected:
        raise HTTPException(status_code=403, detail="Invalid API key")
    return x_api_key


@app.get("/public")
def public_route():
    return {"ok": True}


@app.get("/private", dependencies=[Depends(require_api_key)])
def private_route():
    return {"access": "granted"}
