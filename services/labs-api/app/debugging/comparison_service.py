"""Three-way code comparison engine for Adaptive Debugging.

Compares:
1. Original buggy code (`starter_files`)
2. Student's submitted code (`submitted_files`)
3. Trusted reference solution (`solution_files`) & actual execution/test results

Identifies which intentionally introduced bugs the student has FIXED vs which
remain UNRESOLVED, and detects partial improvement even when the overall
submission has not yet passed 100% of tests.
"""
from __future__ import annotations

import difflib
import re
from typing import Any, Dict, List, Optional

from app.debugging.taxonomy import make_normalized_mistake, normalize_category


def _norm_ws(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip())


def compute_code_diff(
    starter_files: Dict[str, str],
    submitted_files: Dict[str, str],
    solution_files: Dict[str, str],
) -> Dict[str, Any]:
    """Compute structural & line-level diffs across starter, submitted, and reference code."""
    all_paths = sorted(set(starter_files.keys()) | set(submitted_files.keys()) | set(solution_files.keys()))
    changed_files: List[str] = []
    total_added = 0
    total_removed = 0
    diff_chunks: List[str] = []
    starter_ratios: List[float] = []
    solution_ratios: List[float] = []

    for path in all_paths:
        s0 = starter_files.get(path, "")
        s1 = submitted_files.get(path, "")
        s2 = solution_files.get(path, "")

        if s0.strip() != s1.strip():
            changed_files.append(path)

        starter_ratios.append(difflib.SequenceMatcher(None, _norm_ws(s0), _norm_ws(s1)).ratio())
        if s2:
            solution_ratios.append(difflib.SequenceMatcher(None, _norm_ws(s1), _norm_ws(s2)).ratio())

        diff_lines = list(
            difflib.unified_diff(
                s0.splitlines(),
                s1.splitlines(),
                fromfile=f"buggy/{path}",
                tofile=f"submitted/{path}",
                lineterm="",
                n=2,
            )
        )
        if diff_lines:
            for ln in diff_lines:
                if ln.startswith("+") and not ln.startswith("+++"):
                    total_added += 1
                elif ln.startswith("-") and not ln.startswith("---"):
                    total_removed += 1
            diff_chunks.extend(diff_lines[:35])

    avg_starter_sim = round(sum(starter_ratios) / max(1, len(starter_ratios)), 3)
    avg_solution_sim = round(sum(solution_ratios) / max(1, len(solution_ratios)), 3)

    return {
        "changed_files": changed_files,
        "lines_added": total_added,
        "lines_removed": total_removed,
        "similarity_to_starter": avg_starter_sim,
        "similarity_to_solution": avg_solution_sim,
        "unified_diff_excerpt": "\n".join(diff_chunks)[:2000],
    }


def _evaluate_single_bug(
    bug: Dict[str, Any],
    technology: str,
    starter_files: Dict[str, str],
    submitted_files: Dict[str, str],
    solution_files: Dict[str, str],
    eval_result: Dict[str, Any],
) -> Dict[str, Any]:
    """Ground per-bug fixed/unresolved detection in execution tests + 3-way code patterns."""
    all_passed = bool(eval_result.get("all_passed"))
    tests = eval_result.get("tests") or []
    passed_tests = [t for t in tests if t.get("passed")]
    failed_tests = [t for t in tests if not t.get("passed")]

    bug_id = str(bug.get("id") or bug.get("category") or "bug")
    title = str(bug.get("title") or bug.get("description") or bug_id)
    cat = normalize_category(bug.get("category"), "logic_or_edge_case")
    concept = bug.get("concept")
    severity = bug.get("severity")
    target_file = bug.get("file")

    if all_passed:
        return make_normalized_mistake(
            bug_id=bug_id,
            title=title,
            category=cat,
            concept=concept,
            technology=technology,
            severity=severity,
            fixed=True,
            evidence="All verification test cases passed.",
        )

    # Gather code for the target file (or all files if unspecified)
    if target_file and target_file in submitted_files:
        sub_code = submitted_files.get(target_file, "")
        start_code = starter_files.get(target_file, "")
        sol_code = solution_files.get(target_file, "")
    else:
        sub_code = "\n".join(submitted_files.values())
        start_code = "\n".join(starter_files.values())
        sol_code = "\n".join(solution_files.values())

    # 1. Check test-case keyword signals (strongest runtime evidence)
    keywords = [k.lower() for k in (bug.get("test_keywords") or []) if k]
    matched_passed = []
    matched_failed = []
    if keywords and tests:
        for t in passed_tests:
            blob = f"{t.get('name', '')} {t.get('message', '')}".lower()
            if any(k in blob for k in keywords):
                matched_passed.append(t.get("name", "test"))
        for t in failed_tests:
            blob = f"{t.get('name', '')} {t.get('message', '')}".lower()
            if any(k in blob for k in keywords):
                matched_failed.append(t.get("name", "test"))

    # 2. Check static code patterns (fix_patterns & buggy_patterns)
    fix_patterns = bug.get("fix_patterns") or []
    buggy_patterns = bug.get("buggy_patterns") or []

    fix_hits = sum(1 for pat in fix_patterns if re.search(pat, sub_code, re.M))
    buggy_hits = sum(1 for pat in buggy_patterns if re.search(pat, sub_code, re.M))

    code_changed_from_starter = _norm_ws(sub_code) != _norm_ws(start_code)

    fixed = False
    evidence = ""

    if fix_patterns and code_changed_from_starter and fix_hits == len(fix_patterns) and buggy_hits == 0 and not (matched_failed and not matched_passed):
        fixed = True
        if matched_passed:
            evidence = f"Code fix verified and related test(s) passing: {', '.join(matched_passed[:2])}."
        else:
            evidence = "Code diff matches all expected fix patterns relative to reference solution."
    elif matched_failed:
        fixed = False
        evidence = f"Related test(s) still failing: {', '.join(matched_failed[:2])}."
    elif matched_passed and not matched_failed and buggy_hits == 0:
        if not fix_patterns or fix_hits > 0:
            fixed = True
            evidence = f"Related test(s) now passing: {', '.join(matched_passed[:2])}."
        else:
            fixed = False
            evidence = "Expected fix pattern not detected in submitted code."
    elif fix_patterns and code_changed_from_starter:
        # No test explicitly failed for this bug's keywords; check if all fix patterns are now present
        # and none of the buggy patterns remain
        if fix_hits == len(fix_patterns) and buggy_hits == 0:
            fixed = True
            evidence = "Code diff matches expected fix pattern relative to reference solution."
        else:
            fixed = False
            evidence = (
                f"Matched {fix_hits}/{len(fix_patterns)} expected fix pattern(s) "
                f"in {target_file or 'submission'}."
            )
    else:
        # Fallback: compare similarity to solution vs starter for this file
        if code_changed_from_starter and sol_code:
            sim_sol = difflib.SequenceMatcher(None, _norm_ws(sub_code), _norm_ws(sol_code)).ratio()
            sim_start = difflib.SequenceMatcher(None, _norm_ws(sub_code), _norm_ws(start_code)).ratio()
            if sim_sol > 0.92 and sim_sol > sim_start + 0.05 and not matched_failed:
                fixed = True
                evidence = "Submitted code closely aligns with reference fix."
            else:
                fixed = False
                evidence = bug.get("description") or "Bug remains unresolved based on execution output."
        else:
            fixed = False
            evidence = "Original buggy pattern is still present."

    return make_normalized_mistake(
        bug_id=bug_id,
        title=title,
        category=cat,
        concept=concept,
        technology=technology,
        severity=severity,
        fixed=fixed,
        evidence=evidence,
    )


def compare_submission(
    challenge: Dict[str, Any],
    submitted_files: Dict[str, str],
    eval_result: Dict[str, Any],
    *,
    previous_passed_count: Optional[int] = None,
) -> Dict[str, Any]:
    """Run full 3-way comparison between starter code, submitted code, and reference solution."""
    starter_files = challenge.get("starter_files") or {}
    solution_files = challenge.get("solution_files") or {}
    technology = challenge["technology"]

    diff_summary = compute_code_diff(starter_files, submitted_files, solution_files)
    introduced_bugs = challenge.get("introduced_bugs") or []

    evaluated_bugs: List[Dict[str, Any]] = []
    if introduced_bugs:
        for bug in introduced_bugs:
            evaluated_bugs.append(
                _evaluate_single_bug(
                    bug,
                    technology,
                    starter_files,
                    submitted_files,
                    solution_files,
                    eval_result,
                )
            )
    else:
        # Synthesize a single bug entry from the challenge's primary mistake metadata
        evaluated_bugs.append(
            make_normalized_mistake(
                bug_id=challenge.get("mistake_category", "primary_bug"),
                title=challenge.get("title", "Primary Challenge Bug"),
                category=challenge.get("mistake_category", "logic_or_edge_case"),
                concept=challenge.get("learning_concept"),
                technology=technology,
                fixed=bool(eval_result.get("all_passed")),
                evidence=(
                    "All tests passed."
                    if eval_result.get("all_passed")
                    else "One or more verification tests failed."
                ),
            )
        )

    fixed_bugs = [b for b in evaluated_bugs if b["fixed"]]
    unresolved_bugs = [b for b in evaluated_bugs if not b["fixed"]]

    passed_now = int(eval_result.get("passed", 0))
    improved_tests = (
        previous_passed_count is not None and passed_now > previous_passed_count
    )
    student_improved = bool(eval_result.get("all_passed")) or len(fixed_bugs) > 0 or improved_tests

    parts: List[str] = []
    if fixed_bugs:
        parts.append("Fixed: " + ", ".join(b["title"] for b in fixed_bugs) + ".")
    if unresolved_bugs:
        parts.append("Still unresolved: " + ", ".join(b["title"] for b in unresolved_bugs) + ".")
    if not parts:
        parts.append("No bugs detected.")

    return {
        "diff_summary": diff_summary,
        "fixed_bugs": fixed_bugs,
        "unresolved_bugs": unresolved_bugs,
        "evaluated_bugs": evaluated_bugs,
        "student_improved": student_improved,
        "improvement_summary": " ".join(parts),
    }
