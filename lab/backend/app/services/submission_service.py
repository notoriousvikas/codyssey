from datetime import datetime, timezone
from typing import Any, Dict, List
import uuid
from app.core.exceptions import NotFoundException
from app.schemas.submission import (
    RunCodeRequest,
    RunCodeResponse,
    SubmissionRecord,
    SubmitCodeRequest,
    TestCaseResult,
)
from app.services.sandbox_client import sandbox_client


async def run_code(
    db: Any, user_id: str, payload: RunCodeRequest
) -> RunCodeResponse:
    problem = await db["coding_problems"].find_one({"id": payload.problem_id})
    if not problem:
        raise NotFoundException("Problem", payload.problem_id)

    if payload.custom_input is not None:
        cases = [
            {
                "id": "custom",
                "input": payload.custom_input,
                "expected_output": "",
                "is_sample": True,
                "is_custom": True,
            }
        ]
    else:
        tc_docs = await db["test_cases"].find(
            {"problem_id": payload.problem_id, "is_sample": True}
        ).to_list(length=50)
        cases = [
            {
                "id": tc["id"],
                "input": tc["input"],
                "expected_output": tc["expected_output"],
                "is_sample": True,
                "is_custom": False,
            }
            for tc in tc_docs
        ]

    exec_resp = await sandbox_client.execute_batch(
        language=payload.language,
        code=payload.code,
        test_cases=cases,
        time_limit_ms=problem.get("time_limit_ms", 3000),
    )

    session_doc = {
        "id": f"ses_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        "problem_id": payload.problem_id,
        "language": payload.language,
        "verdict": exec_resp["verdict"],
        "execution_time_ms": exec_resp.get("execution_time_ms", 0.0),
        "created_at": datetime.now(timezone.utc),
    }
    await db["execution_sessions"].insert_one(session_doc)

    results = [TestCaseResult(**r) for r in exec_resp.get("results", [])]
    return RunCodeResponse(
        verdict=exec_resp["verdict"],
        passed_count=exec_resp.get("passed_count", 0),
        total_count=exec_resp.get("total_count", len(results)),
        execution_time_ms=exec_resp.get("execution_time_ms", 0.0),
        memory_kb=exec_resp.get("memory_kb", 0),
        stdout=exec_resp.get("stdout", ""),
        stderr=exec_resp.get("stderr", ""),
        compile_error=exec_resp.get("compile_error"),
        results=results,
    )


async def submit_code(
    db: Any, user: Dict[str, Any], payload: SubmitCodeRequest
) -> SubmissionRecord:
    user_id = user["id"]
    problem = await db["coding_problems"].find_one({"id": payload.problem_id})
    if not problem:
        raise NotFoundException("Problem", payload.problem_id)

    tc_docs = await db["test_cases"].find({"problem_id": payload.problem_id}).to_list(length=100)
    cases = [
        {
            "id": tc["id"],
            "input": tc["input"],
            "expected_output": tc["expected_output"],
            "is_sample": tc.get("is_sample", False),
            "is_custom": False,
        }
        for tc in tc_docs
    ]

    exec_resp = await sandbox_client.execute_batch(
        language=payload.language,
        code=payload.code,
        test_cases=cases,
        time_limit_ms=problem.get("time_limit_ms", 3000),
    )

    verdict = exec_resp["verdict"]
    progress = await db["user_progress"].find_one({"user_id": user_id}) or {
        "user_id": user_id,
        "solved_problem_ids": [],
        "attempted_problem_ids": [],
        "completed_lab_ids": [],
        "completed_project_ids": [],
        "xp": user.get("xp", 0),
        "level": user.get("level", 1),
        "streak_days": user.get("streak_days", 1),
    }

    already_solved = payload.problem_id in progress.get("solved_problem_ids", [])
    xp_awarded = 0

    await db["user_progress"].update_one(
        {"user_id": user_id},
        {"$addToSet": {"attempted_problem_ids": payload.problem_id}},
        upsert=True,
    )

    if verdict == "Accepted" and not already_solved:
        xp_awarded = problem.get("xp_reward", 50)
        new_xp = progress.get("xp", 0) + xp_awarded
        new_level = max(1, (new_xp // 250) + 1)
        solved_count = len(set(progress.get("solved_problem_ids", [])) | {payload.problem_id})

        await db["user_progress"].update_one(
            {"user_id": user_id},
            {
                "$addToSet": {"solved_problem_ids": payload.problem_id},
                "$set": {
                    "xp": new_xp,
                    "level": new_level,
                    "updated_at": datetime.now(timezone.utc),
                },
            },
            upsert=True,
        )
        await db["users"].update_one(
            {"id": user_id},
            {"$set": {"xp": new_xp, "level": new_level}},
        )
        await db["leaderboard_entries"].update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "xp": new_xp,
                    "level": new_level,
                    "problems_solved": solved_count,
                }
            },
            upsert=True,
        )

    now = datetime.now(timezone.utc)
    submission_doc = {
        "id": f"sub_{uuid.uuid4().hex[:12]}",
        "problem_id": payload.problem_id,
        "problem_title": problem["title"],
        "user_id": user_id,
        "language": payload.language,
        "code": payload.code,
        "verdict": verdict,
        "passed_count": exec_resp.get("passed_count", 0),
        "total_count": exec_resp.get("total_count", len(cases)),
        "execution_time_ms": exec_resp.get("execution_time_ms", 0.0),
        "memory_kb": exec_resp.get("memory_kb", 0),
        "xp_awarded": xp_awarded,
        "compile_error": exec_resp.get("compile_error"),
        "stderr": exec_resp.get("stderr", ""),
        "results": exec_resp.get("results", []),
        "created_at": now,
    }
    await db["submissions"].insert_one(submission_doc)
    return SubmissionRecord(**submission_doc)


async def list_submissions(
    db: Any, user_id: str, problem_id: str | None = None
) -> List[SubmissionRecord]:
    filt: Dict[str, Any] = {"user_id": user_id}
    if problem_id:
        filt["problem_id"] = problem_id
    docs = (
        await db["submissions"]
        .find(filt)
        .sort("created_at", -1)
        .limit(30)
        .to_list(length=30)
    )
    return [SubmissionRecord(**d) for d in docs]
