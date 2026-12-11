from typing import Any, Dict, List, Optional
import httpx
from app.core.config import settings
from app.core.exceptions import SandboxUnavailableException


class SandboxClient:
    """HTTP client for the isolated code execution sandbox service."""

    def __init__(self, base_url: str = settings.SANDBOX_URL, timeout: float = settings.SANDBOX_TIMEOUT_SECONDS):
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    async def execute_batch(
        self,
        language: str,
        code: str,
        test_cases: List[Dict[str, Any]],
        time_limit_ms: int = 3000,
    ) -> Dict[str, Any]:
        from app.services import online_compiler as oc

        if settings.EXECUTION_PROVIDER.lower() != "local" and oc.configured():
            return await self._execute_via_online_compiler(language, code, test_cases, time_limit_ms)

        payload = {
            "language": language,
            "code": code,
            "test_cases": test_cases,
            "time_limit_ms": time_limit_ms,
        }
        try:
            async with httpx.AsyncClient(timeout=self.timeout + 2.0) as client:
                resp = await client.post(f"{self.base_url}/execute", json=payload)
                resp.raise_for_status()
                return resp.json()
        except httpx.HTTPError as exc:
            raise SandboxUnavailableException(
                f"Isolated execution sandbox error: {exc}"
            ) from exc

    async def _execute_via_online_compiler(
        self,
        language: str,
        code: str,
        test_cases: List[Dict[str, Any]],
        time_limit_ms: int,
    ) -> Dict[str, Any]:
        from app.services import online_compiler as oc

        limit_s = max(1.0, min(time_limit_ms / 1000.0, 15.0))
        if len(test_cases) == 1 and test_cases[0].get("is_custom"):
            tc = test_cases[0]
            res = await oc.run_code(language, code, stdin=tc.get("input", ""), time_limit=limit_s)
            ok = res.get("exit_code") == 0
            verdict = "Executed" if ok else ("Time Limit Exceeded" if res.get("exit_code") == 124 else "Runtime Error")
            ms = round(float(res.get("time") or 0) * 1000, 2)
            mem = int(float(res.get("memory") or 0))
            return {
                "verdict": verdict,
                "passed_count": 1 if ok else 0,
                "total_count": 1,
                "execution_time_ms": ms,
                "memory_kb": mem,
                "stdout": res.get("output") or "",
                "stderr": res.get("error") or "",
                "compile_error": None,
                "results": [
                    {
                        "test_case_id": tc["id"],
                        "passed": ok,
                        "input": tc.get("input", ""),
                        "expected_output": "",
                        "actual_output": (res.get("output") or "").strip(),
                        "stderr": (res.get("error") or "").strip() or None,
                        "execution_time_ms": ms,
                        "is_sample": True,
                    }
                ],
            }

        res = await oc.run_stdin_tests(language, code, test_cases, time_limit=limit_s)
        verdict_map = {
            "accepted": "Accepted",
            "wrong_answer": "Wrong Answer",
            "time_limit_exceeded": "Time Limit Exceeded",
            "memory_limit_exceeded": "Memory Limit Exceeded",
            "runtime_error": "Runtime Error",
            "compilation_error": "Compilation Error",
        }
        overall = verdict_map.get(res.get("verdict", ""), "Wrong Answer")
        results = []
        passed = 0
        max_ms = 0.0
        max_mem = 0
        first_out, first_err = "", ""
        for idx, (tc, tr) in enumerate(zip(test_cases, res.get("tests") or [])):
            is_ok = tr.get("verdict") == "accepted"
            if is_ok:
                passed += 1
            ms = round(float(tr.get("time") or 0) * 1000, 2)
            max_ms = max(max_ms, ms)
            max_mem = max(max_mem, int(float(tr.get("memory") or 0)))
            out_s = (tr.get("output") or "").strip()
            err_s = (tr.get("error") or "").strip()
            if idx == 0:
                first_out, first_err = out_s, err_s
            is_sample = tc.get("is_sample", False)
            results.append(
                {
                    "test_case_id": tc["id"],
                    "passed": is_ok,
                    "input": tc["input"] if is_sample else "[Hidden]",
                    "expected_output": tc["expected_output"] if is_sample else "[Hidden]",
                    "actual_output": out_s if is_sample else ("[Hidden]" if is_ok else out_s),
                    "stderr": err_s or None,
                    "execution_time_ms": ms,
                    "is_sample": is_sample,
                }
            )
        return {
            "verdict": overall,
            "passed_count": passed,
            "total_count": len(test_cases),
            "execution_time_ms": max_ms,
            "memory_kb": max_mem,
            "stdout": first_out,
            "stderr": first_err,
            "compile_error": first_err if overall == "Compilation Error" else None,
            "results": results,
        }

    async def health(self) -> bool:
        from app.services import online_compiler as oc

        if settings.EXECUTION_PROVIDER.lower() != "local" and oc.configured():
            return True
        try:
            async with httpx.AsyncClient(timeout=2.0) as client:
                resp = await client.get(f"{self.base_url}/health")
                return resp.status_code == 200
        except httpx.HTTPError:
            return False

    async def run_project(self, job: Dict[str, Any]) -> Dict[str, Any]:
        """Run a multi-file lab workspace (server + hidden HTTP tests) in the sandbox."""
        headers = {"X-Sandbox-Token": settings.SANDBOX_TOKEN} if settings.SANDBOX_TOKEN else {}
        timeout = float(job.get("timeout_s", 25)) + 30.0
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                resp = await client.post(f"{self.base_url}/run-project", json=job, headers=headers)
                resp.raise_for_status()
                return resp.json()
        except httpx.HTTPError as exc:
            raise SandboxUnavailableException(
                f"Execution sandbox is unreachable at {self.base_url} ({type(exc).__name__}). "
                "Start it with: cd sandbox && uvicorn main:app --port 8001"
            ) from exc

    async def capabilities(self) -> Dict[str, Any]:
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                resp = await client.get(f"{self.base_url}/capabilities")
                resp.raise_for_status()
                return resp.json()
        except httpx.HTTPError:
            return {}


sandbox_client = SandboxClient()
