"""Mistake Classification Service.

Grounds mistake detection in actual execution output, test results, and the
3-way comparison engine (`comparison_service`), optionally refining semantic
classification via Groq while normalizing every finding into canonical taxonomy
entries without duplicate/unrelated weaknesses.
"""
from __future__ import annotations

import re
from typing import Any, Dict, List, Tuple

from app.debugging import comparison_service, groq_client
from app.debugging.taxonomy import (
    MISTAKE_CATEGORIES,
    classify_mistake_heuristic,
    make_normalized_mistake,
    normalize_category,
)


def extract_structured_errors(eval_result: Dict[str, Any]) -> Tuple[List[str], List[str]]:
    """Split raw execution output into (compiler_errors, runtime_errors)."""
    output = (eval_result.get("output") or "").strip()
    status = str(eval_result.get("status") or "").lower()
    compiler_errors: List[str] = []
    runtime_errors: List[str] = []

    if not output:
        return compiler_errors, runtime_errors

    lines = [ln.strip() for ln in output.splitlines() if ln.strip()]
    compile_pat = re.compile(
        r"(SyntaxError|IndentationError|TabError|Unexpected token|ParseError|Compilation error)",
        re.I,
    )
    runtime_pat = re.compile(
        r"(ReferenceError|TypeError|NameError|ImportError|ModuleNotFoundError|"
        r"AttributeError|KeyError|ValueError|ZeroDivisionError|ERR_HTTP_HEADERS_SENT|"
        r"UnhandledPromiseRejection|AssertionError|MongoServerError|QueryError|Traceback)",
        re.I,
    )

    for ln in lines:
        if compile_pat.search(ln) and ln not in compiler_errors:
            compiler_errors.append(ln[:300])
        elif runtime_pat.search(ln) and ln not in runtime_errors:
            runtime_errors.append(ln[:300])

    if status == "compile_error" and not compiler_errors:
        compiler_errors.append(output[:300])
    elif status in ("runtime_error", "timeout") and not runtime_errors:
        runtime_errors.append(output[:300])

    return compiler_errors[:10], runtime_errors[:10]


async def analyze_submission_mistakes(
    challenge: Dict[str, Any],
    submitted_files: Dict[str, str],
    eval_result: Dict[str, Any],
    *,
    previous_passed_count: int | None = None,
) -> Dict[str, Any]:
    """Run 3-way comparison + grounded mistake classification for a student submission."""
    technology = challenge["technology"]
    solved = bool(eval_result.get("all_passed"))
    compiler_errors, runtime_errors = extract_structured_errors(eval_result)

    comparison = comparison_service.compare_submission(
        challenge,
        submitted_files,
        eval_result,
        previous_passed_count=previous_passed_count,
    )

    fixed_bugs = list(comparison["fixed_bugs"])
    unresolved_bugs = list(comparison["unresolved_bugs"])

    # Deduplicated normalized mistake records keyed by (category, concept)
    merged: Dict[Tuple[str, str], Dict[str, Any]] = {}
    for item in comparison["evaluated_bugs"]:
        key = (item["category"], item["concept"])
        if key not in merged:
            merged[key] = dict(item)
        else:
            # If any bug in the same (category, concept) is still unresolved, mark fixed=False
            merged[key]["fixed"] = merged[key]["fixed"] and item["fixed"]

    if not solved:
        # Also run deterministic heuristic on actual execution output/errors
        h_cat, h_concept = classify_mistake_heuristic(
            technology=technology,
            challenge_mistake_category=challenge.get("mistake_category", "logic_or_edge_case"),
            challenge_concept=challenge.get("learning_concept", "routing_and_status_codes"),
            error_output=eval_result.get("output", ""),
            failed_tests=eval_result.get("failed_tests", []),
            submitted_files=submitted_files,
        )

        # If a new syntax/runtime error was introduced by the student, record it explicitly
        if compiler_errors or h_cat == "syntax_or_runtime_error":
            syn_key = ("syntax_or_runtime_error", challenge.get("learning_concept", h_concept))
            if syn_key not in merged:
                syn_item = make_normalized_mistake(
                    bug_id="introduced_syntax_runtime",
                    title="Syntax or Runtime Error",
                    category="syntax_or_runtime_error",
                    concept=challenge.get("learning_concept", h_concept),
                    technology=technology,
                    severity="high",
                    fixed=False,
                    evidence=(compiler_errors[0] if compiler_errors else (runtime_errors[0] if runtime_errors else "Runtime failure")),
                )
                merged[syn_key] = syn_item
                unresolved_bugs.append(syn_item)

        # Optionally refine primary semantic category with Groq (grounded in diff + test failures)
        primary_category = unresolved_bugs[0]["category"] if unresolved_bugs else h_cat
        primary_concept = unresolved_bugs[0]["concept"] if unresolved_bugs else h_concept

        if groq_client.is_configured() and not compiler_errors:
            valid_cats = ", ".join(sorted(MISTAKE_CATEGORIES.keys()))
            failed_summary = "\n".join(
                f"- {t.get('name')}: {t.get('message')}"
                for t in (eval_result.get("failed_tests") or [])[:5]
            )
            ai_res = await groq_client.chat_json(
                [
                    {
                        "role": "system",
                        "content": (
                            "You classify remaining programming debugging mistakes based strictly on "
                            "failed tests, runtime output, and code diff. "
                            f"Allowed category IDs: {valid_cats}. "
                            "Return strict JSON: {\"primary_category\": \"<id>\", \"concept\": \"<snake_case>\", "
                            "\"severity\": \"low|medium|high\", \"summary\": \"<1 sentence>\"}."
                        ),
                    },
                    {
                        "role": "user",
                        "content": (
                            f"Technology: {technology}\n"
                            f"Challenge concept: {challenge.get('learning_concept')}\n"
                            f"Failed tests:\n{failed_summary or 'None'}\n"
                            f"Execution output:\n{(eval_result.get('output') or '')[:700]}\n"
                            f"Code diff:\n{comparison['diff_summary']['unified_diff_excerpt'][:900]}"
                        ),
                    },
                ],
                temperature=0.1,
                max_tokens=160,
                timeout=10.0,
            )
            if ai_res and ai_res.get("primary_category"):
                norm_cat = normalize_category(ai_res["primary_category"], fallback=primary_category)
                primary_category = norm_cat
                primary_concept = str(ai_res.get("concept") or MISTAKE_CATEGORIES[norm_cat]["concept"])
                # Ensure this normalized category is represented if not already present
                ai_key = (primary_category, primary_concept)
                if ai_key not in merged:
                    merged[ai_key] = make_normalized_mistake(
                        category=primary_category,
                        concept=primary_concept,
                        technology=technology,
                        severity=ai_res.get("severity") if ai_res.get("severity") in ("low", "medium", "high") else None,
                        fixed=False,
                        evidence=str(ai_res.get("summary") or "Identified from test failure and code diff."),
                    )
    else:
        primary_category = "none"
        primary_concept = challenge.get("learning_concept", "general")

    detected_mistakes = list(merged.values())

    return {
        "primary_category": primary_category,
        "primary_concept": primary_concept,
        "detected_mistakes": detected_mistakes,
        "fixed_bugs": fixed_bugs,
        "unresolved_bugs": unresolved_bugs,
        "compiler_errors": compiler_errors,
        "runtime_errors": runtime_errors,
        "diff_summary": comparison["diff_summary"],
        "student_improved": comparison["student_improved"],
        "improvement_summary": comparison["improvement_summary"],
    }
