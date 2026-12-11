"""Client for the hosted OnlineCompiler.io execution API (https://api.onlinecompiler.io).

Used as the *default* execution backend for labs so we do not have to operate our own sandbox:
  * single-file runs (playground, DSA / stdin-stdout problems)  -> /api/run-code-sync/, /api/run-tests/
  * multi-file projects with hidden tests                       -> /api/run-tests/ with `suite`
    (nodejs-24-tests pack: Node 24 + Express 5 + jsonwebtoken + bcrypt;
     python-3.14-tests pack: pytest + FastAPI + httpx + PyJWT)

The API key is read from the server environment (ONLINECOMPILER_API_KEY) and is never sent to the browser.
Hosted sandboxes have no MongoDB, so labs that need it are routed to the local lab sandbox instead.
"""
from __future__ import annotations

import asyncio
import json
from typing import Any, Dict, List, Optional

import httpx

from app.core.config import settings
from app.core.exceptions import SandboxUnavailableException

BASE_URL = "https://api.onlinecompiler.io"

COMPILERS = {
    "python": "python-3.14",
    "javascript": "nodejs-24",
    "java": "openjdk-25",
    "cpp": "g++-15",
}


def configured() -> bool:
    return bool(settings.ONLINECOMPILER_API_KEY)


async def _post(path: str, body: Dict[str, Any], timeout: float = 70.0) -> Dict[str, Any]:
    if not configured():
        raise SandboxUnavailableException("ONLINECOMPILER_API_KEY is not configured on the server")
    headers = {"Authorization": settings.ONLINECOMPILER_API_KEY, "Content-Type": "application/json"}
    last: Optional[str] = None
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                resp = await client.post(f"{BASE_URL}{path}", json=body, headers=headers)
            if resp.status_code == 429:  # runs-at-once / busy: documented as retryable
                last = "rate limited"
                await asyncio.sleep(1.5 * (attempt + 1))
                continue
            if resp.status_code >= 400:
                try:
                    detail = resp.json().get("error", resp.text)
                except Exception:
                    detail = resp.text
                raise SandboxUnavailableException(f"Execution service rejected the request ({resp.status_code}): {detail}")
            return resp.json()
        except httpx.HTTPError as exc:
            last = f"{type(exc).__name__}: {exc}"
            await asyncio.sleep(1.0)
    raise SandboxUnavailableException(f"Execution service unavailable ({last})")


async def run_code(language: str, code: str, stdin: str = "", time_limit: float = 10, files: Optional[List[Dict[str, str]]] = None) -> Dict[str, Any]:
    body: Dict[str, Any] = {"compiler": COMPILERS[language], "code": code, "input": stdin, "time_limit": time_limit}
    if files:
        body["files"] = files
    return await _post("/api/run-code-sync/", body)


async def run_stdin_tests(language: str, code: str, tests: List[Dict[str, Any]], time_limit: float = 5) -> Dict[str, Any]:
    body = {
        "compiler": COMPILERS[language],
        "code": code,
        "tests": [
            {"input": t["input"], "expected_output": t["expected_output"], **({"hidden": True} if not t.get("is_sample", True) else {})}
            for t in tests
        ],
        "time_limit": time_limit,
    }
    return await _post("/api/run-tests/", body)


async def run_suite(compiler: str, files: Dict[str, str], command: Optional[str] = None, preset: Optional[str] = None, time_limit: int = 30) -> Dict[str, Any]:
    suite: Dict[str, Any] = {}
    if command:
        suite["command"] = command
    elif preset:
        suite["preset"] = preset
    body = {
        "compiler": compiler,
        "suite": suite,
        "files": [{"name": n, "content": c} for n, c in files.items()],
        "time_limit": time_limit,
    }
    return await _post("/api/run-tests/", body, timeout=time_limit + 40)


def dumps(obj: Any) -> str:
    return json.dumps(obj, separators=(",", ":"))
