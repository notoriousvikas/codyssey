"""Isolated execution and test-case evaluation for debugging challenges.

Reuses the existing execution providers:
- Node.js + Express & Python + FastAPI -> `app.devlabs.runner.run_job` (OnlineCompiler.io / sandbox)
- Database Lab (MongoDB)               -> `app.devlabs.mongo_lab` (safe parsed mongosh execution)

Never executes arbitrary student code inside the main FastAPI process.
"""
from __future__ import annotations

import json
import re
from typing import Any, Dict, List, Tuple

from app.core.exceptions import AppException
from app.devlabs import mongo_lab
from app.devlabs.runner import run_job
from app.debugging.taxonomy import TECHNOLOGIES

MAX_FILES = 25
MAX_FILE_CHARS = 100_000


class DebuggingValidationError(AppException):
    def __init__(self, detail: str, status_code: int = 400):
        super().__init__(status_code, detail, "DEBUGGING_ERROR")


def clean_files(files: Dict[str, str]) -> Dict[str, str]:
    if not files or not isinstance(files, dict):
        raise DebuggingValidationError("At least one file is required.")
    if len(files) > MAX_FILES:
        raise DebuggingValidationError(f"Too many files (max {MAX_FILES}).")
    cleaned: Dict[str, str] = {}
    for raw_path, content in files.items():
        if not isinstance(raw_path, str) or not isinstance(content, str):
            raise DebuggingValidationError("File paths and contents must be strings.")
        p = raw_path.replace("\\", "/").lstrip("/")
        parts = p.split("/")
        if (
            not p
            or ".." in parts
            or any(x == "" for x in parts)
            or len(p) > 120
            or p.startswith(("cy_lab", ".cy", "node_modules"))
        ):
            raise DebuggingValidationError(f"Illegal file path: {raw_path}")
        if len(content) > MAX_FILE_CHARS:
            raise DebuggingValidationError(f"File too large: {p}")
        cleaned[p] = content
    return cleaned


def is_unchanged_from_starter(starter_files: Dict[str, str], submitted_files: Dict[str, str]) -> bool:
    """Return True if submitted files are effectively identical to the original buggy starter files."""
    if set(starter_files.keys()) != set(submitted_files.keys()):
        return False
    for path, starter_src in starter_files.items():
        if starter_src.strip() != submitted_files.get(path, "").strip():
            return False
    return True


def _extract_mongo_query(files: Dict[str, str]) -> str:
    for name in ("query.mongodb.js", "query.js", "query.mongodb"):
        if name in files and files[name].strip():
            return files[name].strip()
    for content in files.values():
        if content.strip():
            return content.strip()
    raise DebuggingValidationError("MongoDB query file is empty.")


def _test_titles_count(challenge: Dict[str, Any]) -> int:
    tests = challenge.get("hidden_tests") or {}
    if not tests:
        return 1 if challenge["technology"] == "mongodb" else 0
    count = 0
    for src in tests.values():
        count += len(re.findall(r'\btest\s*\(\s*["\']', src))
        count += len(re.findall(r"^\s*(?:async\s+)?def test_\w+", src, re.M))
    return max(count, 1)


async def run_challenge_code(
    challenge: Dict[str, Any],
    files: Dict[str, str],
    student_id: str,
    requests: List[Dict[str, Any]] | None = None,
) -> Dict[str, Any]:
    """Run student code without grading (Run button)."""
    cleaned = clean_files(files)
    tech = challenge["technology"]

    if tech == "mongodb":
        query = _extract_mongo_query(cleaned)
        try:
            await mongo_lab.reset_dataset(student_id)
            res = await mongo_lab.execute(student_id, query)
            return {
                "status": "ok",
                "output": json.dumps(res.get("result"), indent=2, default=str),
                "duration_ms": res.get("duration_ms", 0),
                "provider": "mongodb-practice",
                "isolation": "per-student-namespace",
                "responses": [],
                "error": None,
            }
        except Exception as exc:
            return {
                "status": "runtime_error",
                "output": str(exc),
                "duration_ms": 0,
                "provider": "mongodb-practice",
                "isolation": "per-student-namespace",
                "responses": [],
                "error": str(exc),
            }

    tech_meta = TECHNOLOGIES[tech]
    mode = "request" if requests else "run"
    job = {
        "runtime": tech_meta["runtime"],
        "mode": mode,
        "entry": challenge.get("entry") or tech_meta["entry"],
        "files": cleaned,
        "hidden_files": {},
        "tests": {},
        "only": [],
        "requests": requests or [],
        "stdin": "",
        "needs_mongo": bool(challenge.get("needs_mongo", False)),
        "env": {},
        "timeout_s": 20,
    }
    res = await run_job(job)
    return {
        "status": res.get("status", "ok"),
        "output": res.get("output", ""),
        "duration_ms": res.get("duration_ms", 0),
        "provider": res.get("provider", "unknown"),
        "isolation": res.get("isolation", "sandbox"),
        "responses": res.get("responses", []),
        "error": res.get("output") if res.get("status") not in ("ok", "passed") else None,
    }


async def evaluate_challenge_submission(
    challenge: Dict[str, Any],
    files: Dict[str, str],
    student_id: str,
) -> Dict[str, Any]:
    """Execute hidden test cases against submitted files and return structured verdict."""
    cleaned = clean_files(files)
    tech = challenge["technology"]

    if tech == "mongodb":
        return await _evaluate_mongo(challenge, cleaned, student_id)

    tech_meta = TECHNOLOGIES[tech]
    hidden_tests = challenge.get("hidden_tests") or {}
    if not hidden_tests:
        raise DebuggingValidationError("Challenge has no hidden tests configured.", 500)

    job = {
        "runtime": tech_meta["runtime"],
        "mode": "test",
        "entry": challenge.get("entry") or tech_meta["entry"],
        "files": cleaned,
        "hidden_files": {},
        "tests": hidden_tests,
        "only": [],
        "requests": [],
        "stdin": "",
        "needs_mongo": bool(challenge.get("needs_mongo", False)),
        "env": {},
        "timeout_s": 25,
    }
    res = await run_job(job)
    tests = list(res.get("tests") or [])
    expected_n = _test_titles_count(challenge)
    passed_count = sum(1 for t in tests if t.get("passed"))
    total = max(expected_n, len(tests))
    all_passed = (
        res.get("status") in ("passed", "failed")
        and len(tests) >= expected_n
        and expected_n > 0
        and passed_count == len(tests)
    )
    failed_tests = [
        {
            "name": t.get("name", "unnamed test"),
            "file": t.get("file", "tests"),
            "message": (t.get("message") or "Assertion failed")[:500],
        }
        for t in tests
        if not t.get("passed")
    ]
    return {
        "status": "passed" if all_passed else res.get("status", "failed"),
        "all_passed": all_passed,
        "passed": passed_count,
        "total": total,
        "tests": tests,
        "failed_tests": failed_tests,
        "output": (res.get("output") or "")[:4000],
        "duration_ms": res.get("duration_ms", 0),
        "provider": res.get("provider", "unknown"),
        "isolation": res.get("isolation", "sandbox"),
    }


async def _evaluate_mongo(
    challenge: Dict[str, Any],
    files: Dict[str, str],
    student_id: str,
) -> Dict[str, Any]:
    """Evaluate a MongoDB debugging challenge by comparing against its hidden reference query."""
    query = _extract_mongo_query(files)
    meta = challenge.get("mongo_eval") or {}
    ref_query = meta.get("reference_query")
    if not ref_query:
        raise DebuggingValidationError("MongoDB challenge is missing reference evaluation.", 500)

    kind = meta.get("kind", "read")
    coll = meta.get("collection", "products")
    ordered = bool(meta.get("ordered", False))
    ignore_ids = bool(meta.get("ignore_ids", False))

    try:
        await mongo_lab.reset_dataset(student_id)
        student = await mongo_lab.execute(student_id, query)

        if kind == "read":
            s_res = mongo_lab._normalise(student["result"], ignore_ids)
            await mongo_lab.reset_dataset(student_id)
            ref = await mongo_lab.execute(student_id, ref_query)
            r_res = mongo_lab._normalise(ref["result"], ignore_ids)
            if not ordered and isinstance(s_res, list) and isinstance(r_res, list):
                s_res = sorted(s_res, key=lambda d: json.dumps(d, sort_keys=True))
                r_res = sorted(r_res, key=lambda d: json.dumps(d, sort_keys=True))
            ok = s_res == r_res
            detail = (
                "Query result matches expected documents and ordering."
                if ok
                else f"Expected {len(r_res) if isinstance(r_res, list) else 'matching'} result(s), "
                     f"got {len(s_res) if isinstance(s_res, list) else 'different'} result(s). "
                     "Check filter operators, projection fields, and sort direction."
            )
            output = json.dumps(student.get("result"), indent=2, default=str)[:3000]
        elif kind == "index":
            s_idx = sorted(
                json.dumps(i["key"]) + str(bool(i.get("unique")))
                for i in (await mongo_lab.execute(student_id, f"db.{coll}.getIndexes()"))["result"]
            )
            await mongo_lab.reset_dataset(student_id)
            await mongo_lab.execute(student_id, ref_query)
            r_idx = sorted(
                json.dumps(i["key"]) + str(bool(i.get("unique")))
                for i in (await mongo_lab.execute(student_id, f"db.{coll}.getIndexes()"))["result"]
            )
            ok = s_idx == r_idx
            detail = (
                "Index definition matches expected key order and options."
                if ok
                else "Collection indexes do not match the expected key order or uniqueness options."
            )
            output = json.dumps(student.get("result"), indent=2, default=str)[:3000]
        else:
            s_snap = await mongo_lab._snapshot(student_id, coll, ignore_ids)
            await mongo_lab.reset_dataset(student_id)
            await mongo_lab.execute(student_id, ref_query)
            r_snap = await mongo_lab._snapshot(student_id, coll, ignore_ids)
            ok = s_snap == r_snap
            detail = (
                "Collection state matches expected post-write snapshot."
                if ok
                else f"Collection state differs from expected snapshot ({len(s_snap)} vs {len(r_snap)} docs)."
            )
            output = json.dumps(student.get("result"), indent=2, default=str)[:3000]

        await mongo_lab.reset_dataset(student_id)
        test_item = {
            "file": f"mongodb/{coll}",
            "name": f"MongoDB {kind} verification on `{coll}`",
            "passed": ok,
            "message": "" if ok else detail,
        }
        return {
            "status": "passed" if ok else "failed",
            "all_passed": ok,
            "passed": 1 if ok else 0,
            "total": 1,
            "tests": [test_item],
            "failed_tests": [] if ok else [test_item],
            "output": output,
            "duration_ms": student.get("duration_ms", 0),
            "provider": "mongodb-practice",
            "isolation": "per-student-namespace",
        }
    except Exception as exc:
        err_msg = str(exc)
        test_item = {
            "file": f"mongodb/{coll}",
            "name": f"MongoDB {kind} verification on `{coll}`",
            "passed": False,
            "message": err_msg[:500],
        }
        return {
            "status": "failed",
            "all_passed": False,
            "passed": 0,
            "total": 1,
            "tests": [test_item],
            "failed_tests": [test_item],
            "output": err_msg[:3000],
            "duration_ms": 0,
            "provider": "mongodb-practice",
            "isolation": "per-student-namespace",
        }
