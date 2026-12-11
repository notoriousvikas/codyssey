"""Adaptive Difficulty Service for the Debugging Engine.

Determines the next appropriate difficulty (`beginner`, `intermediate`, `advanced`)
per technology and overall based on real performance: solved challenges, average
attempts, recent pass rate, and hint dependency.
"""
from __future__ import annotations

from collections import defaultdict
from typing import Any, Dict, List, Optional

from app.debugging.taxonomy import DIFFICULTY_ORDER, TECHNOLOGIES


def compute_recommended_difficulty(
    submissions: List[Dict[str, Any]],
    technology: Optional[str] = None,
) -> str:
    """Compute adaptive difficulty from chronological-desc submission history."""
    filtered = [s for s in submissions if not technology or s.get("technology") == technology]
    if not filtered:
        return "beginner"

    by_challenge: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for s in filtered:
        by_challenge[s["challenge_id"]].append(s)

    solved_by_diff: Dict[str, List[int]] = defaultdict(list)
    for cid, subs in by_challenge.items():
        solved_subs = [s for s in subs if s.get("solved")]
        if solved_subs:
            diff = subs[0].get("difficulty", "beginner")
            # Use attempts up to first solve so re-submitting an already-solved challenge doesn't penalize progression
            attempts_to_solve = min(int(s.get("attempt_number") or len(subs)) for s in solved_subs)
            solved_by_diff[diff].append(attempts_to_solve)

    # Recent pass rate over last 6 submissions
    recent = filtered[:6]
    recent_pass_rate = sum(1 for s in recent if s.get("solved")) / max(1, len(recent))

    beg_solved = solved_by_diff.get("beginner", [])
    int_solved = solved_by_diff.get("intermediate", [])

    # Advance to advanced if intermediate challenges are solved cleanly (avg attempts <= 3.0)
    if len(int_solved) >= 1 and (sum(int_solved) / len(int_solved)) <= 3.0 and recent_pass_rate >= 0.35:
        return "advanced"
    # Advance to intermediate if beginner challenges are solved cleanly (avg attempts <= 3.0)
    if len(beg_solved) >= 1 and (sum(beg_solved) / len(beg_solved)) <= 3.0 and recent_pass_rate >= 0.25:
        return "intermediate"
    return "beginner"


def compute_difficulty_by_tech(submissions: List[Dict[str, Any]]) -> Dict[str, str]:
    return {
        tech_id: compute_recommended_difficulty(submissions, tech_id)
        for tech_id in TECHNOLOGIES
    }


def resolve_target_difficulty(
    profile: Dict[str, Any],
    technology: str,
    requested_difficulty: Optional[str] = None,
) -> str:
    if requested_difficulty and requested_difficulty.lower() in DIFFICULTY_ORDER:
        return requested_difficulty.lower()
    return (profile.get("difficulty_by_tech") or {}).get(
        technology, profile.get("recommended_difficulty", "beginner")
    )
