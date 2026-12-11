"""Submission Lifecycle & Operational API Logging Service.

Keeps student submission history (`debug_submissions`) strictly separate from
operational API telemetry (`debug_api_logs`), and never stores credentials,
tokens, or unnecessary personal data in logs.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.debugging import mistake_classifier


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


async def log_api_event(
    db: Any,
    *,
    endpoint: str,
    method: str,
    status_code: int,
    duration_ms: float,
    correlation_id: Optional[str] = None,
    technology: Optional[str] = None,
    challenge_id: Optional[str] = None,
    action: Optional[str] = None,
) -> Dict[str, Any]:
    """Persist sanitized operational API metadata to `debug_api_logs` (no tokens or PII)."""
    entry = {
        "id": f"dlog_{uuid.uuid4().hex[:12]}",
        "correlation_id": correlation_id or f"cid_{uuid.uuid4().hex[:12]}",
        "endpoint": endpoint,
        "method": method.upper(),
        "status_code": int(status_code),
        "duration_ms": round(float(duration_ms), 2),
        "technology": technology,
        "challenge_id": challenge_id,
        "action": action,
        "timestamp": _utc_now(),
    }
    await db["debug_api_logs"].insert_one(entry)
    return entry


async def create_submission_record(
    db: Any,
    student_id: str,
    challenge: Dict[str, Any],
    submitted_files: Dict[str, str],
    eval_result: Dict[str, Any],
    *,
    unchanged: bool = False,
    correlation_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Capture the complete submission lifecycle, run 3-way comparison & mistake classification, and store in MongoDB."""
    prior_subs = (
        await db["debug_submissions"]
        .find({"student_id": student_id, "challenge_id": challenge["id"]})
        .sort("timestamp", -1)
        .to_list(length=50)
    )
    attempt_number = len(prior_subs) + 1
    previous_passed = prior_subs[0].get("passed_count") if prior_subs else None

    solved = bool(eval_result.get("all_passed")) and not unchanged

    analysis = await mistake_classifier.analyze_submission_mistakes(
        challenge,
        submitted_files,
        eval_result,
        previous_passed_count=previous_passed,
    )

    tests = list(eval_result.get("tests") or [])
    passed_test_cases = [
        {"name": t.get("name", "unnamed test"), "file": t.get("file", "tests")}
        for t in tests
        if t.get("passed")
    ]
    failed_test_cases = list(eval_result.get("failed_tests") or [])

    doc = {
        "id": f"dsub_{uuid.uuid4().hex[:12]}",
        "correlation_id": correlation_id or f"cid_{uuid.uuid4().hex[:12]}",
        "student_id": student_id,
        "lab_category": challenge.get("lab_category", "backend"),
        "technology": challenge["technology"],
        "topic": challenge.get("topic") or challenge.get("learning_concept", "general"),
        "challenge_id": challenge["id"],
        "challenge_title": challenge["title"],
        "challenge_version": challenge.get("version", "1.0.0"),
        "difficulty": challenge.get("difficulty", "beginner"),
        "attempt_number": attempt_number,
        "original_buggy_code": challenge.get("starter_files", {}),
        "submitted_code": submitted_files,
        "execution_output": (eval_result.get("output") or "")[:4000],
        "error_info": (eval_result.get("output") or "")[:2000],
        "compiler_errors": analysis["compiler_errors"],
        "runtime_errors": analysis["runtime_errors"],
        "passed_test_cases": passed_test_cases,
        "failed_test_cases": failed_test_cases,
        "passed_count": int(eval_result.get("passed", len(passed_test_cases))),
        "total_tests": int(eval_result.get("total", len(tests))),
        "execution_status": eval_result.get("status", "passed" if solved else "failed"),
        "duration_ms": eval_result.get("duration_ms", 0),
        "provider": eval_result.get("provider", "unknown"),
        "detected_mistakes": analysis["detected_mistakes"],
        "fixed_bugs": analysis["fixed_bugs"],
        "unresolved_bugs": analysis["unresolved_bugs"],
        "student_improved": analysis["student_improved"],
        "improvement_summary": analysis["improvement_summary"],
        "diff_summary": analysis["diff_summary"],
        "mistake_category": "none" if solved else analysis["primary_category"],
        "concept_involved": challenge.get("learning_concept", "general") if solved else analysis["primary_concept"],
        "solved": solved,
        "unchanged_submission": unchanged,
        "timestamp": _utc_now(),
    }
    await db["debug_submissions"].insert_one(doc)
    return doc


async def list_challenge_submissions(
    db: Any,
    student_id: str,
    challenge_id: str,
    limit: int = 20,
) -> List[Dict[str, Any]]:
    """Return submission history for a specific student and challenge."""
    subs = (
        await db["debug_submissions"]
        .find({"student_id": student_id, "challenge_id": challenge_id})
        .sort("timestamp", -1)
        .limit(limit)
        .to_list(length=limit)
    )
    items = []
    for s in subs:
        ts = s.get("timestamp")
        items.append(
            {
                "id": s["id"],
                "challenge_id": s["challenge_id"],
                "challenge_version": s.get("challenge_version", "1.0.0"),
                "attempt_number": s["attempt_number"],
                "solved": bool(s.get("solved")),
                "execution_status": s.get("execution_status", "passed" if s.get("solved") else "failed"),
                "passed_count": s.get("passed_count", 0),
                "total_tests": s.get("total_tests", 0),
                "duration_ms": s.get("duration_ms", 0),
                "mistake_category": s.get("mistake_category", "none"),
                "fixed_bugs": s.get("fixed_bugs", []),
                "unresolved_bugs": s.get("unresolved_bugs", []),
                "student_improved": bool(s.get("student_improved")),
                "improvement_summary": s.get("improvement_summary", ""),
                "timestamp": ts.isoformat() if hasattr(ts, "isoformat") else str(ts),
            }
        )
    return items
