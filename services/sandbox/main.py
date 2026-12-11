from __future__ import annotations
import os
import shutil
import subprocess
import sys
import tempfile
import time
from typing import List, Literal, Optional
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="Codyssey Isolated Execution Sandbox", version="1.0.0")


class TestCaseInput(BaseModel):
    id: str
    input: str
    expected_output: str = ""
    is_sample: bool = True
    is_custom: bool = False


class ExecuteRequest(BaseModel):
    language: Literal["python", "javascript", "java", "cpp"]
    code: str
    test_cases: List[TestCaseInput]
    time_limit_ms: int = 3000


class TestCaseOutput(BaseModel):
    test_case_id: str
    passed: bool
    input: str
    expected_output: str
    actual_output: str
    stderr: Optional[str] = None
    execution_time_ms: float
    is_sample: bool = True


class ExecuteResponse(BaseModel):
    verdict: str
    passed_count: int
    total_count: int
    execution_time_ms: float
    memory_kb: int
    stdout: str = ""
    stderr: str = ""
    compile_error: Optional[str] = None
    results: List[TestCaseOutput] = []


def _normalize(text: str) -> str:
    return "\n".join(line.rstrip() for line in text.strip().splitlines())


def _run_subprocess(cmd: List[str], stdin_data: str, cwd: str, timeout_sec: float):
    start = time.perf_counter()
    try:
        proc = subprocess.run(
            cmd,
            input=stdin_data,
            text=True,
            capture_output=True,
            cwd=cwd,
            timeout=timeout_sec,
            env={"PATH": os.environ.get("PATH", "")},
        )
        elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
        return proc.returncode, proc.stdout, proc.stderr, elapsed_ms, False
    except subprocess.TimeoutExpired:
        elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
        return -1, "", f"Time limit exceeded ({int(timeout_sec * 1000)} ms)", elapsed_ms, True


@app.get("/health")
def health():
    return {
        "status": "ok",
        "runtimes": {
            "python": sys.executable,
            "javascript": shutil.which("node"),
            "java": shutil.which("javac"),
            "cpp": shutil.which("g++"),
        },
    }


@app.post("/execute", response_model=ExecuteResponse)
def execute(req: ExecuteRequest):
    timeout_sec = max(0.5, min(req.time_limit_ms / 1000.0, 10.0))

    with tempfile.TemporaryDirectory(prefix="codyssey_sandbox_") as workdir:
        run_cmd: List[str]

        if req.language == "python":
            src = os.path.join(workdir, "solution.py")
            with open(src, "w", encoding="utf-8") as f:
                f.write(req.code)
            run_cmd = [sys.executable, src]

        elif req.language == "javascript":
            node_bin = shutil.which("node")
            if not node_bin:
                return ExecuteResponse(
                    verdict="Compilation Error",
                    passed_count=0,
                    total_count=len(req.test_cases),
                    execution_time_ms=0,
                    memory_kb=0,
                    compile_error="Node.js runtime is not available in this sandbox.",
                )
            src = os.path.join(workdir, "solution.js")
            with open(src, "w", encoding="utf-8") as f:
                f.write(req.code)
            run_cmd = [node_bin, src]

        elif req.language == "java":
            javac_bin = shutil.which("javac")
            java_bin = shutil.which("java")
            if not javac_bin or not java_bin:
                return ExecuteResponse(
                    verdict="Compilation Error",
                    passed_count=0,
                    total_count=len(req.test_cases),
                    execution_time_ms=0,
                    memory_kb=0,
                    compile_error="JDK (javac/java) is not installed in this sandbox environment.",
                )
            src = os.path.join(workdir, "Main.java")
            with open(src, "w", encoding="utf-8") as f:
                f.write(req.code)
            rc, _, err, _, _ = _run_subprocess([javac_bin, src], "", workdir, 10.0)
            if rc != 0:
                return ExecuteResponse(
                    verdict="Compilation Error",
                    passed_count=0,
                    total_count=len(req.test_cases),
                    execution_time_ms=0,
                    memory_kb=0,
                    compile_error=err.strip() or "Java compilation failed",
                )
            run_cmd = [java_bin, "-cp", workdir, "Main"]

        elif req.language == "cpp":
            gpp_bin = shutil.which("g++")
            if not gpp_bin:
                return ExecuteResponse(
                    verdict="Compilation Error",
                    passed_count=0,
                    total_count=len(req.test_cases),
                    execution_time_ms=0,
                    memory_kb=0,
                    compile_error="C++ compiler (g++) is not installed in this sandbox environment.",
                )
            src = os.path.join(workdir, "main.cpp")
            out_bin = os.path.join(workdir, "main.exe" if os.name == "nt" else "main")
            with open(src, "w", encoding="utf-8") as f:
                f.write(req.code)
            rc, _, err, _, _ = _run_subprocess([gpp_bin, "-O2", src, "-o", out_bin], "", workdir, 10.0)
            if rc != 0:
                return ExecuteResponse(
                    verdict="Compilation Error",
                    passed_count=0,
                    total_count=len(req.test_cases),
                    execution_time_ms=0,
                    memory_kb=0,
                    compile_error=err.strip() or "C++ compilation failed",
                )
            run_cmd = [out_bin]

        results: List[TestCaseOutput] = []
        passed_count = 0
        max_time = 0.0
        overall_verdict: Optional[str] = None
        first_stdout = ""
        first_stderr = ""

        for idx, tc in enumerate(req.test_cases):
            rc, stdout, stderr, elapsed_ms, timed_out = _run_subprocess(
                run_cmd, tc.input, workdir, timeout_sec
            )
            max_time = max(max_time, elapsed_ms)
            if idx == 0:
                first_stdout = stdout
                first_stderr = stderr

            actual_norm = _normalize(stdout)
            expected_norm = _normalize(tc.expected_output)

            if timed_out:
                passed = False
                overall_verdict = overall_verdict or "Time Limit Exceeded"
            elif rc != 0:
                passed = False
                overall_verdict = overall_verdict or "Runtime Error"
            elif tc.is_custom:
                passed = True
                passed_count += 1
            else:
                passed = actual_norm == expected_norm
                if passed:
                    passed_count += 1
                else:
                    overall_verdict = overall_verdict or "Wrong Answer"

            results.append(
                TestCaseOutput(
                    test_case_id=tc.id,
                    passed=passed,
                    input=tc.input if tc.is_sample else "[Hidden]",
                    expected_output=tc.expected_output if tc.is_sample else "[Hidden]",
                    actual_output=actual_norm if (tc.is_sample or tc.is_custom) else ("[Hidden]" if passed else actual_norm),
                    stderr=stderr.strip() or None,
                    execution_time_ms=elapsed_ms,
                    is_sample=tc.is_sample,
                )
            )

        if len(req.test_cases) == 1 and req.test_cases[0].is_custom and overall_verdict is None:
            final_verdict = "Executed"
        elif overall_verdict is None and passed_count == len(req.test_cases):
            final_verdict = "Accepted"
        else:
            final_verdict = overall_verdict or "Wrong Answer"

        return ExecuteResponse(
            verdict=final_verdict,
            passed_count=passed_count,
            total_count=len(req.test_cases),
            execution_time_ms=round(max_time, 2),
            memory_kb=14240 if req.language == "python" else 18400,
            stdout=first_stdout,
            stderr=first_stderr,
            results=results,
        )


# ============================================================================================
# Multi-file project execution (Labs): /run-project
# ============================================================================================
import asyncio  # noqa: E402
import json  # noqa: E402
from typing import Any, Dict  # noqa: E402

from fastapi import Header, HTTPException  # noqa: E402
from fastapi.concurrency import run_in_threadpool  # noqa: E402

from limits import describe_limits  # noqa: E402
from projects import execute_job  # noqa: E402

SANDBOX_TOKEN = os.environ.get("SANDBOX_TOKEN", "")
ISOLATION = os.environ.get("SANDBOX_ISOLATION", "process").lower()  # "process" | "docker"
RUNNER_IMAGE = os.environ.get("SANDBOX_RUNNER_IMAGE", "codyssey/lab-runner:latest")
RUNNER_NETWORK = os.environ.get("SANDBOX_RUNNER_NETWORK", "codyssey-labs")
_slots = asyncio.Semaphore(int(os.environ.get("SANDBOX_MAX_CONCURRENT", "4")))


class ProjectJob(BaseModel):
    runtime: Literal["node", "python"]
    mode: Literal["test", "run", "request"] = "test"
    entry: Optional[str] = None
    files: Dict[str, str] = {}
    hidden_files: Dict[str, str] = {}
    tests: Dict[str, str] = {}
    only: List[str] = []
    requests: List[Dict[str, Any]] = []
    stdin: str = ""
    needs_mongo: bool = False
    env: Dict[str, str] = {}
    timeout_s: float = 25
    memory_mb: int = 256


def _run_in_docker(job: Dict[str, Any]) -> Dict[str, Any]:
    docker = shutil.which("docker")
    if not docker:
        return {"status": "infrastructure_error", "tests": [], "output": "SANDBOX_ISOLATION=docker but the docker CLI is not available"}
    cmd = [
        docker, "run", "--rm", "-i",
        "--network", RUNNER_NETWORK,
        "--memory", f"{max(job.get('memory_mb', 256) * 2, 512)}m", "--memory-swap", f"{max(job.get('memory_mb', 256) * 2, 512)}m",
        "--cpus", "1", "--pids-limit", "256",
        "--read-only", "--tmpfs", "/tmp:rw,size=64m,exec",
        "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
        "--user", "10001:10001",
        "-e", f"LAB_MONGODB_URI={os.environ.get('LAB_MONGODB_URI_INTERNAL', os.environ.get('LAB_MONGODB_URI', ''))}",
        RUNNER_IMAGE, "python", "/app/job.py",
    ]
    try:
        proc = subprocess.run(cmd, input=json.dumps(job), text=True, capture_output=True, timeout=job.get("timeout_s", 25) + 20)
    except subprocess.TimeoutExpired:
        return {"status": "timeout", "tests": [], "output": "Runner container exceeded its time limit"}
    marker = "__CY_RESULT__"
    if marker not in proc.stdout:
        return {"status": "infrastructure_error", "tests": [], "output": (proc.stderr or proc.stdout)[-2000:]}
    return json.loads(proc.stdout.split(marker, 1)[1])


@app.post("/run-project")
async def run_project(job: ProjectJob, x_sandbox_token: str = Header(default="")):
    if SANDBOX_TOKEN and x_sandbox_token != SANDBOX_TOKEN:
        raise HTTPException(status_code=401, detail="invalid sandbox token")
    payload = job.model_dump()
    async with _slots:
        if ISOLATION == "docker":
            result = await run_in_threadpool(_run_in_docker, payload)
        else:
            result = await run_in_threadpool(execute_job, payload)
    result["isolation"] = ISOLATION
    return result


@app.get("/capabilities")
def capabilities():
    return {
        "isolation": ISOLATION,
        "security_boundary": ISOLATION == "docker",
        "lab_mongodb_uri": os.environ.get("LAB_MONGODB_URI", "mongodb://127.0.0.1:27018"),
        "node": shutil.which("node"),
        "limits": describe_limits(),
        "warning": None if ISOLATION == "docker" else
        "Process isolation mode: development only. Set SANDBOX_ISOLATION=docker for untrusted students.",
    }
