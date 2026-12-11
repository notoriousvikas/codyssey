"""Multi-file project execution for Codyssey labs.

Architecture (identical in process mode and docker mode):

    student workspace  ->  student process (server / rpc / script)     [restricted]
    hidden tests       ->  trusted test-runner process (Node)          [talks HTTP only]

The test-runner never shares a process with student code, so student code cannot read the
test sources from memory or forge results. In ``docker`` isolation mode the whole job runs
inside a throw-away container (see ``job.py`` / ``runner.Dockerfile``).
"""
from __future__ import annotations

import http.client
import json
import os
import shutil
import site
import socket
import subprocess
import sys
import tempfile
import threading
import time
import uuid
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

from limits import LimitedProcess

HERE = os.path.dirname(os.path.abspath(__file__))
NODE_RUNTIME = os.path.join(HERE, "runtime", "node")
PY_RUNTIME = os.path.join(HERE, "runtime", "python")

MAX_FILES = 80
MAX_FILE_BYTES = 256 * 1024
MAX_TOTAL_BYTES = 2 * 1024 * 1024
MAX_OUTPUT_BYTES = 64 * 1024


DEFAULT_LAB_MONGO = "mongodb://127.0.0.1:27018"


class JobError(Exception):
    pass


# ----------------------------------------------------------------------------- helpers
def _safe_rel(path: str) -> str:
    p = path.replace("\\", "/").lstrip("/")
    parts = [x for x in p.split("/") if x not in ("", ".")]
    if not parts or any(x == ".." for x in parts) or ":" in parts[0]:
        raise JobError(f"Illegal file path: {path!r}")
    if parts[0] in ("node_modules", ".cy"):
        raise JobError(f"Path {path!r} is reserved")
    return "/".join(parts)


def _write_tree(root: str, files: Dict[str, str], *, check_reserved: bool = True) -> None:
    if len(files) > MAX_FILES:
        raise JobError(f"Too many files (max {MAX_FILES})")
    total = 0
    for rel, content in files.items():
        r = _safe_rel(rel) if check_reserved else rel.replace("\\", "/").lstrip("/")
        data = content.encode("utf-8")
        if len(data) > MAX_FILE_BYTES:
            raise JobError(f"File {rel} is too large (max {MAX_FILE_BYTES // 1024} KB)")
        total += len(data)
        if total > MAX_TOTAL_BYTES:
            raise JobError("Workspace is too large")
        dest = os.path.join(root, *r.split("/"))
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, "wb") as fh:
            fh.write(data)


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class _Collector(threading.Thread):
    """Drains a pipe into a bounded buffer so a chatty student program can never block or OOM us."""

    def __init__(self, stream) -> None:
        super().__init__(daemon=True)
        self.stream = stream
        self.buf = bytearray()
        self.truncated = False
        self.start()

    def run(self) -> None:
        try:
            while True:
                chunk = self.stream.read1(4096) if hasattr(self.stream, "read1") else self.stream.read(4096)
                if not chunk:
                    break
                if len(self.buf) < MAX_OUTPUT_BYTES:
                    self.buf.extend(chunk[: MAX_OUTPUT_BYTES - len(self.buf)])
                else:
                    self.truncated = True
        except Exception:
            pass

    def text(self) -> str:
        t = self.buf.decode("utf-8", errors="replace")
        return t + ("\nâ€¦ output truncated â€¦" if self.truncated else "")


def _base_env(work: str) -> Dict[str, str]:
    env: Dict[str, str] = {
        "TEMP": os.path.join(work, ".tmp"),
        "TMP": os.path.join(work, ".tmp"),
        "TMPDIR": os.path.join(work, ".tmp"),
        "HOME": work,
        "USERPROFILE": work,
        "CI": "1",
    }
    os.makedirs(env["TEMP"], exist_ok=True)
    if os.name == "nt":
        env["SystemRoot"] = os.environ.get("SystemRoot", r"C:\Windows")
        env["PATH"] = os.path.dirname(sys.executable) + os.pathsep + os.path.join(env["SystemRoot"], "System32")
    else:
        env["PATH"] = "/usr/local/bin:/usr/bin:/bin"
    return env


def _python_read_roots() -> List[str]:
    roots = []
    try:
        roots += site.getsitepackages()
        roots.append(site.getusersitepackages())
    except Exception:
        pass
    roots.append(PY_RUNTIME)
    return roots


def _mongo_uri_for(db_name: str) -> Optional[str]:
    base = (os.environ.get("LAB_MONGODB_URI") or os.environ.get("MONGODB_URI") or DEFAULT_LAB_MONGO).strip()
    if not base:
        return None
    parsed = urlparse(base)
    if not parsed.scheme.startswith("mongodb"):
        return None
    q = f"?{parsed.query}" if parsed.query else ""
    return f"{parsed.scheme}://{parsed.netloc}/{db_name}{q}"


def _mongo_reachable(uri: Optional[str]) -> bool:
    if not uri:
        return False
    parsed = urlparse(uri)
    if parsed.scheme == "mongodb+srv":
        return True  # Atlas SRV records resolve via DNS inside the driver
    netloc = parsed.netloc.rsplit("@", 1)[-1].split(",")[0]
    host, _, port = netloc.partition(":")
    try:
        with socket.create_connection((host or "127.0.0.1", int(port or 27017)), timeout=1.5):
            return True
    except OSError:
        return False


def _mongo_host(uri: Optional[str]) -> str:
    if not uri:
        return ""
    netloc = urlparse(uri).netloc.rsplit("@", 1)[-1]
    return netloc.split(",")[0].split(":")[0]


# ----------------------------------------------------------------------------- spawning
def _student_command(job: Dict[str, Any], work: str, port: int) -> List[str]:
    runtime = job["runtime"]
    entry: str = job.get("entry") or ("server.js" if runtime == "node" else "uvicorn:app.main:app")
    memory_mb = int(job.get("memory_mb", 256))
    if runtime == "node":
        node = shutil.which("node")
        if not node:
            raise JobError("Node.js is not installed on the sandbox host")
        flags = [
            "--permission",
            f"--allow-fs-read={work}",
            f"--allow-fs-read={NODE_RUNTIME}",
            f"--allow-fs-write={work}",
            f"--max-old-space-size={memory_mb}",
        ]
        if entry.startswith("rpc:"):
            return [node, *flags, os.path.join(work, ".cy", "rpc.js"), _safe_rel(entry[4:])]
        if entry.startswith("script:"):
            return [node, *flags, _safe_rel(entry[7:])]
        return [node, *flags, _safe_rel(entry)]
    if runtime == "python":
        if entry.startswith("rpc:"):
            return [sys.executable, "-B", os.path.join(work, ".cy", "rpc.py"), entry[4:]]
        if entry.startswith("script:"):
            return [sys.executable, "-B", _safe_rel(entry[7:])]
        if entry.startswith("uvicorn:"):
            return [
                sys.executable, "-B", "-m", "uvicorn", entry[8:],
                "--host", "127.0.0.1", "--port", str(port), "--log-level", "info",
            ]
        return [sys.executable, "-B", _safe_rel(entry)]
    raise JobError(f"Unsupported runtime {runtime!r}")


def _student_env(job: Dict[str, Any], work: str, port: int, mongo_uri: Optional[str], jwt_secret: str) -> Dict[str, str]:
    env = _base_env(work)
    env.update(
        {
            "PORT": str(port),
            "NODE_ENV": "test",
            "JWT_SECRET": jwt_secret,
            "APP_ENV": "test",
            "PYTHONUNBUFFERED": "1",
        }
    )
    if mongo_uri:
        env["MONGODB_URI"] = mongo_uri
        env["MONGO_URI"] = mongo_uri
        env["DATABASE_URL"] = mongo_uri
    env.update({k: str(v) for k, v in (job.get("env") or {}).items() if k.isidentifier()})
    if job["runtime"] == "node":
        env["NODE_PATH"] = os.path.join(NODE_RUNTIME, "node_modules")
    else:
        env["PYTHONPATH"] = os.pathsep.join([PY_RUNTIME, work])
        env["CY_GUARD"] = "1"
        env["CY_WORK"] = work
        env["CY_ALLOW_READ"] = os.pathsep.join(_python_read_roots())
        env["CY_ALLOW_HOSTS"] = _mongo_host(mongo_uri)
    return env


def _wait_ready(proc: LimitedProcess, port: int, deadline: float) -> bool:
    while time.time() < deadline:
        if proc.poll() is not None:
            return False
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.3):
                return True
        except OSError:
            time.sleep(0.15)
    return False


def _http_request(port: int, req: Dict[str, Any]) -> Dict[str, Any]:
    url = req.get("url", "/")
    if not url.startswith("/"):
        parsed = urlparse(url)
        url = (parsed.path or "/") + (f"?{parsed.query}" if parsed.query else "")
    headers = {str(k): str(v) for k, v in (req.get("headers") or {}).items()}
    body = req.get("body")
    if body is not None and not isinstance(body, (str, bytes)):
        body = json.dumps(body)
    if isinstance(body, str) and body and "content-type" not in {k.lower() for k in headers}:
        headers["Content-Type"] = "application/json"
    t0 = time.perf_counter()
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=6)
    try:
        conn.request(req.get("method", "GET").upper(), url, body=body or None, headers=headers)
        resp = conn.getresponse()
        raw = resp.read(256 * 1024)
        return {
            "status_code": resp.status,
            "headers": {k.lower(): v for k, v in resp.getheaders()},
            "body": raw.decode("utf-8", errors="replace"),
            "response_time_ms": round((time.perf_counter() - t0) * 1000, 1),
        }
    except Exception as exc:
        return {"status_code": 0, "headers": {}, "body": "", "error": f"{type(exc).__name__}: {exc}", "response_time_ms": 0}
    finally:
        conn.close()


# ----------------------------------------------------------------------------- the job
def execute_job(job: Dict[str, Any]) -> Dict[str, Any]:
    started = time.perf_counter()
    result: Dict[str, Any] = {
        "status": "infrastructure_error", "tests": [], "passed": 0, "total": 0, "output": "",
        "exit_code": None, "responses": [], "duration_ms": 0,
    }
    try:
        _execute(job, result)
    except JobError as exc:
        result.update(status="invalid_request", output=str(exc))
    except Exception as exc:  # pragma: no cover - defensive
        result.update(status="infrastructure_error", output=f"Sandbox error: {type(exc).__name__}: {exc}")
    result["duration_ms"] = round((time.perf_counter() - started) * 1000)
    result["passed"] = sum(1 for t in result["tests"] if t.get("passed"))
    result["total"] = len(result["tests"])
    return result


def _execute(job: Dict[str, Any], result: Dict[str, Any]) -> None:
    runtime = job.get("runtime")
    if runtime not in ("node", "python"):
        raise JobError("runtime must be 'node' or 'python'")
    mode = job.get("mode", "test")
    timeout_s = max(3.0, min(float(job.get("timeout_s", 25)), 60.0))
    needs_mongo = bool(job.get("needs_mongo"))
    deadline = time.time() + timeout_s

    with tempfile.TemporaryDirectory(prefix="cy_job_") as base:
        work = os.path.join(base, "work")
        tests_dir = os.path.join(base, "tests")
        os.makedirs(work)
        os.makedirs(tests_dir)
        _write_tree(work, job.get("files") or {})
        _write_tree(work, job.get("hidden_files") or {}, check_reserved=False)
        cy = os.path.join(work, ".cy")
        os.makedirs(cy, exist_ok=True)
        shutil.copy(os.path.join(NODE_RUNTIME, "rpc.js"), cy)
        shutil.copy(os.path.join(PY_RUNTIME, "rpc.py"), cy)
        for name, content in (job.get("tests") or {}).items():
            safe = os.path.basename(name)
            if not safe.endswith(".js"):
                raise JobError("test files must be .js")
            with open(os.path.join(tests_dir, safe), "w", encoding="utf-8") as fh:
                fh.write(content)

        db_name = f"cy_{uuid.uuid4().hex[:12]}"
        mongo_uri = _mongo_uri_for(db_name)
        if needs_mongo and not mongo_uri:
            result.update(
                status="infrastructure_error",
                output="This lab needs MongoDB, but LAB_MONGODB_URI is not configured on the sandbox service.\n"
                "Start the lab database (see README: 'Lab MongoDB') and restart the sandbox.",
            )
            return
        if needs_mongo and not _mongo_reachable(mongo_uri):
            result.update(
                status="infrastructure_error",
                output="The lab MongoDB is not reachable. Start it (`node sandbox/devtools/dev_mongo.js` or "
                "`docker compose up labs-mongo`) and check LAB_MONGODB_URI on the sandbox service.",
            )
            return
        jwt_secret = uuid.uuid4().hex
        port = _free_port()
        entry = job.get("entry") or ""

        # ---- plain script run (Run button for scripts / stdin programs)
        if mode == "run" and entry.startswith("script:"):
            cmd = _student_command(job, work, port)
            stdin_data = (job.get("stdin") or "").encode("utf-8")
            proc = LimitedProcess(
                cmd, work, _student_env(job, work, port, mongo_uri if needs_mongo else None, jwt_secret),
                memory_mb=int(job.get("memory_mb", 256)), cpu_seconds=int(timeout_s) + 2,
                stdin=subprocess.PIPE, stderr=subprocess.STDOUT,
            )
            out = _Collector(proc.proc.stdout)
            try:
                proc.proc.stdin.write(stdin_data)
                proc.proc.stdin.close()
            except Exception:
                pass
            try:
                proc.proc.wait(timeout=max(1.0, deadline - time.time()))
                timed_out = False
            except Exception:
                timed_out = True
            proc.kill_tree()
            out.join(timeout=1)
            result.update(
                status="timeout" if timed_out else ("ok" if proc.proc.returncode == 0 else "runtime_error"),
                output=out.text() + ("\n[process killed: time limit exceeded]" if timed_out else ""),
                exit_code=None if timed_out else proc.proc.returncode,
            )
            return

        # ---- server based modes: test / request / run
        cmd = _student_command(job, work, port)
        proc = LimitedProcess(
            cmd, work, _student_env(job, work, port, mongo_uri, jwt_secret),
            memory_mb=int(job.get("memory_mb", 256)), cpu_seconds=int(timeout_s) + 5,
            stderr=subprocess.STDOUT,
        )
        collector = _Collector(proc.proc.stdout)
        try:
            ready = _wait_ready(proc, port, min(deadline, time.time() + float(job.get("startup_timeout_s", 10))))
            if not ready:
                exited = proc.poll() is not None
                time.sleep(0.2)
                result.update(
                    status="startup_failed",
                    exit_code=proc.proc.returncode if exited else None,
                    output=collector.text()
                    + ("\n[process exited before listening]" if exited else f"\n[server did not start listening on PORT={port} in time]"),
                )
                return

            if mode == "request":
                responses = [_http_request(port, r) for r in (job.get("requests") or [])[:20]]
                time.sleep(0.15)
                result.update(status="ok", responses=responses, output=collector.text())
                return

            if mode == "run":
                time.sleep(0.4)
                result.update(status="ok", output=collector.text() + f"\n[server started successfully on PORT={port}]")
                return

            # mode == test : run hidden tests in a separate trusted process
            node = shutil.which("node")
            if not node:
                result.update(status="infrastructure_error", output="Node.js is required to run lab tests")
                return
            out_file = os.path.join(base, "results.json")
            args = [
                node, os.path.join(NODE_RUNTIME, "testrunner.js"),
                "--base", f"http://127.0.0.1:{port}", "--tests", tests_dir, "--out", out_file,
                "--timeout", "8000",
            ]
            if job.get("only"):
                args += ["--only", ",".join(job["only"])]
            if mongo_uri:
                args += ["--mongo", mongo_uri.rsplit("/", 1)[0], "--db", db_name]
            env = {k: v for k, v in _base_env(work).items()}
            env.update({"NODE_PATH": os.path.join(NODE_RUNTIME, "node_modules"), "JWT_SECRET": jwt_secret})
            runner = LimitedProcess(args, base, env, memory_mb=512, cpu_seconds=int(timeout_s) + 5,
                                    stderr=subprocess.STDOUT)
            runner_out = _Collector(runner.proc.stdout)
            try:
                runner.proc.wait(timeout=max(2.0, deadline - time.time()))
            except Exception:
                runner.kill_tree()
                result.update(status="timeout", output=collector.text() + "\n[tests exceeded the time limit]")
                return
            runner.kill_tree()
            runner_out.join(timeout=1)
            if not os.path.exists(out_file):
                result.update(status="infrastructure_error", output=runner_out.text() or "test runner produced no results")
                return
            data = json.load(open(out_file, encoding="utf-8"))
            if data.get("fatal"):
                result.update(status="infrastructure_error", output=data["fatal"])
                return
            result["tests"] = data["tests"]
            result["status"] = "passed" if data["tests"] and all(t["passed"] for t in data["tests"]) else "failed"
            alive = proc.poll() is None
            result["output"] = collector.text() + ("" if alive else "\n[server process crashed during tests]")
        finally:
            proc.kill_tree()
            collector.join(timeout=1)
