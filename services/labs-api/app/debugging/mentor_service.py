"""AI Debugging Mentor: 4-level progressive hints & conceptual error explanation.

CRITICAL PHILOSOPHY:
- The mentor NEVER immediately returns the complete corrected code.
- Level 1 (Direction): Conceptual hint without identifying the exact line.
- Level 2 (Narrow down): Identify the general section or concept where the issue exists.
- Level 3 (Debugging guidance): Explain the specific mistake and concept, without full code.
- Level 4 (Small code clue): Provide a small relevant syntax example or partial 1-3 line clue.
- Complete solution is ONLY revealed after the challenge is solved or via an explicit
  learning review (gated behind >= 3 failed attempts).
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional
import uuid

from app.debugging import groq_client, profile_service, rag_service, store
from app.debugging.evaluator import DebuggingValidationError
from app.debugging.taxonomy import category_meta

HINT_LEVEL_META = {
    1: {
        "name": "Direction",
        "rule": (
            "Give a brief conceptual hint (2-3 sentences max) pointing the student in the right direction. "
            "Do NOT mention exact line numbers, do NOT name the exact fix, and do NOT include any code."
        ),
    },
    2: {
        "name": "Narrow Down",
        "rule": (
            "Identify the general function, route, query stage, or concept where the bug lives (2-3 sentences max). "
            "Do NOT write the fixed code and do NOT include code blocks."
        ),
    },
    3: {
        "name": "Debugging Guidance",
        "rule": (
            "Explain the specific mistake and the underlying programming concept required to fix it (3-4 sentences max). "
            "Still do NOT provide the full corrected implementation or replace the student's code."
        ),
    },
    4: {
        "name": "Small Code Clue",
        "rule": (
            "Provide a tiny syntax example or partial 1-3 line code clue illustrating the pattern needed. "
            "NEVER provide the entire fixed file, NEVER rewrite the whole function, and NEVER give away the full solution."
        ),
    },
}


async def get_progressive_hint(
    db: Any,
    student_id: str,
    challenge: Dict[str, Any],
    submitted_files: Dict[str, str],
    requested_level: Optional[int] = None,
    last_error: str = "",
) -> Dict[str, Any]:
    """Generate and persist the next progressive hint (levels 1..4) for this student & challenge."""
    ws = await store.get_workspace(db, student_id, challenge["id"]) or {
        "student_id": student_id,
        "challenge_id": challenge["id"],
        "files": submitted_files,
        "hint_level": 0,
        "hints_given": [],
        "revealed_review": False,
    }
    current_level = int(ws.get("hint_level", 0))
    if requested_level is None:
        level = min(4, current_level + 1)
    else:
        # Prevent skipping ahead more than 1 level at a time to preserve progressive discovery
        level = max(1, min(4, requested_level))
        if level > current_level + 1:
            level = min(4, current_level + 1)

    level_info = HINT_LEVEL_META[level]
    profile = await profile_service.get_profile(db, student_id)
    past_mistakes = [m["label"] for m in (profile.get("repeated_mistakes") or [])[:3]]

    # Fallback curated hint for this level (always guaranteed safe & progressive)
    curated_hints = challenge.get("progressive_hints") or []
    fallback_hint = (
        curated_hints[level - 1]
        if len(curated_hints) >= level
        else f"Review the requirements for {challenge['learning_concept'].replace('_', ' ')} and trace the failing test."
    )

    hint_text = fallback_hint
    ai_powered = False

    if groq_client.is_configured():
        rag_chunks = await rag_service.retrieve_context(
            db,
            technology=challenge["technology"],
            topic=challenge.get("topic"),
            concepts=[challenge.get("learning_concept", "")],
            mistake_categories=[challenge.get("mistake_category", "")],
            query_text=last_error[:200],
            top_k=2,
        )
        rag_snippet = rag_service.format_rag_prompt_block(rag_chunks, max_chars=700)
        code_snapshot = "\n\n".join(
            f"--- {fname} ---\n{src[:1800]}" for fname, src in list(submitted_files.items())[:3]
        )
        system_prompt = (
            "You are a strict Socratic AI Debugging Mentor on a developer learning platform.\n"
            "ABSOLUTE RULES:\n"
            "1. NEVER provide the complete corrected code or rewrite the student's file.\n"
            "2. Guide the student to discover and fix the bug themselves.\n"
            f"3. Current Hint Level: {level}/4 ({level_info['name']}).\n"
            f"4. Level instruction: {level_info['rule']}\n"
            "5. Be concise, technical, and encouraging. Respond with plain text (no JSON)."
        )
        user_prompt = (
            f"Challenge: {challenge['title']} ({challenge['technology']} / {challenge['difficulty']})\n"
            f"Problem: {challenge['problem_description']}\n"
            f"Learning concept: {challenge['learning_concept']}\n"
            f"Student's recurring mistakes: {', '.join(past_mistakes) or 'None recorded yet'}\n"
            f"Reference knowledge:\n{rag_snippet}\n"
            f"Latest error / test output:\n{(last_error or 'No run output yet')[:800]}\n\n"
            f"Student's current code:\n{code_snapshot}\n\n"
            f"Reference guidance for level {level} (use as inspiration, adapt to student's current code, never leak full solution):\n"
            f"{fallback_hint}"
        )
        ai_hint = await groq_client.chat_completion(
            [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.3,
            max_tokens=260,
            timeout=15.0,
        )
        if ai_hint:
            hint_text = groq_client.sanitize_hint_no_full_solution(
                ai_hint, level, challenge.get("solution_files") or {}
            )
            ai_powered = True

    hints_given = list(ws.get("hints_given") or [])
    entry = {
        "level": level,
        "level_name": level_info["name"],
        "hint": hint_text,
        "ai_powered": ai_powered,
    }
    # Replace if re-requested at same level, otherwise append
    hints_given = [h for h in hints_given if h.get("level") != level]
    hints_given.append(entry)
    hints_given.sort(key=lambda h: h["level"])

    new_max_level = max(current_level, level)
    await db["debug_workspaces"].update_one(
        {"student_id": student_id, "challenge_id": challenge["id"]},
        {
            "$set": {
                "student_id": student_id,
                "challenge_id": challenge["id"],
                "files": submitted_files,
                "hint_level": new_max_level,
                "hints_given": hints_given,
                "revealed_review": ws.get("revealed_review", False),
                "updated_at": store.utc_now(),
            }
        },
        upsert=True,
    )

    # Track hint usage in `debug_hint_events` for analytics & adaptive learning
    await db["debug_hint_events"].insert_one(
        {
            "id": f"dhint_{uuid.uuid4().hex[:12]}",
            "student_id": student_id,
            "challenge_id": challenge["id"],
            "technology": challenge["technology"],
            "concept": challenge.get("learning_concept", "general"),
            "level": level,
            "ai_powered": ai_powered,
            "timestamp": store.utc_now(),
        }
    )
    await profile_service.recompute_profile(db, student_id)

    return {
        "level": level,
        "level_name": level_info["name"],
        "hint": hint_text,
        "ai_powered": ai_powered,
        "max_level": 4,
        "has_next_hint": level < 4,
        "hints_given": hints_given,
    }


async def explain_error(
    db: Any,
    student_id: str,
    challenge: Dict[str, Any],
    error_output: str,
    failed_tests: List[Dict[str, Any]],
    submitted_files: Dict[str, str],
) -> Dict[str, Any]:
    """Explain an error or failed test conceptually without giving away the full fix."""
    profile = await profile_service.get_profile(db, student_id)
    cat_info = category_meta(challenge.get("mistake_category", "logic_or_edge_case"))

    failed_lines = "\n".join(
        f"- {t.get('name', 'Test')}: {t.get('message', '')}" for t in (failed_tests or [])[:5]
    )
    fallback_explanation = (
        f"The failing check points to an issue related to **{cat_info['label']}** "
        f"({cat_info['description']}). Inspect the assertion diff or runtime message below "
        "and compare what your code actually returns against the expected behaviour."
    )

    explanation = fallback_explanation
    ai_powered = False

    if groq_client.is_configured() and (error_output.strip() or failed_lines.strip()):
        system_prompt = (
            "You are an AI Debugging Mentor explaining a compiler, runtime, or test assertion error.\n"
            "RULES:\n"
            "1. Explain WHAT the error means and WHY it happens conceptually (3-5 sentences).\n"
            "2. Suggest ONE concrete debugging step the student can take to verify their assumption.\n"
            "3. NEVER provide the complete corrected code or fixed function."
        )
        user_prompt = (
            f"Technology: {challenge['technology']}\n"
            f"Challenge: {challenge['title']}\n"
            f"Concept: {challenge['learning_concept']}\n"
            f"Failed tests:\n{failed_lines or 'None'}\n"
            f"Terminal/error output:\n{error_output[:1200]}"
        )
        ai_text = await groq_client.chat_completion(
            [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.25,
            max_tokens=300,
            timeout=15.0,
        )
        if ai_text:
            explanation = groq_client.sanitize_hint_no_full_solution(
                ai_text, 2, challenge.get("solution_files") or {}
            )
            ai_powered = True

    return {
        "explanation": explanation,
        "ai_powered": ai_powered,
        "related_concepts": challenge.get("related_concepts") or cat_info["related_concepts"],
        "previous_mistakes": [
            m for m in (profile.get("repeated_mistakes") or [])[:4]
        ],
    }


async def get_learning_review(
    db: Any,
    student_id: str,
    challenge: Dict[str, Any],
) -> Dict[str, Any]:
    """Reveal the complete reference solution ONLY after solving or >= 3 failed attempts."""
    submissions = await db["debug_submissions"].find(
        {"student_id": student_id, "challenge_id": challenge["id"]}
    ).to_list(length=100)
    solved = any(s.get("solved") for s in submissions)
    attempts = len(submissions)

    if not solved and attempts < 3:
        raise DebuggingValidationError(
            "Complete the challenge or make at least 3 debugging attempts before unlocking the learning review.",
            status_code=403,
        )

    await db["debug_workspaces"].update_one(
        {"student_id": student_id, "challenge_id": challenge["id"]},
        {"$set": {"revealed_review": True, "updated_at": store.utc_now()}},
        upsert=True,
    )

    return {
        "challenge_id": challenge["id"],
        "solved": solved,
        "attempts": attempts,
        "solution_files": challenge.get("solution_files") or {},
        "bug_explanations": challenge.get("bug_explanations") or [],
        "expected_behaviour": challenge.get("expected_behaviour", ""),
        "evaluation_criteria": challenge.get("evaluation_criteria", []),
        "xp_penalty": not solved,
    }
