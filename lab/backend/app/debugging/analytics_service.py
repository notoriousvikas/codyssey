"""Analytics Service for 'My Debugging Intelligence'.

All statistics, weak/improved/strong concepts, hint usage, mistake trends, and
adaptive recommendations are computed strictly from persisted MongoDB records.
Never fabricates learning statistics.
"""
from __future__ import annotations

from typing import Any, Dict, Optional, Tuple

from app.debugging import groq_client, store
from app.debugging.taxonomy import DIFFICULTY_ORDER


async def build_intelligence_dashboard(
    db: Any,
    student_id: str,
    profile: Dict[str, Any],
    technology: Optional[str] = None,
) -> Dict[str, Any]:
    """Build the 'My Debugging Intelligence' dashboard response grounded in real data."""
    all_challenges = await store.list_challenges(db, technology=technology)
    solved_set = set(profile.get("solved_challenge_ids") or [])

    weak_concepts = [c["concept"] for c in profile.get("weak_concepts", [])]
    repeated_cats = [m["category"] for m in profile.get("repeated_mistakes", [])]

    recommended = None
    unsolved = [c for c in all_challenges if c["id"] not in solved_set]
    if unsolved:
        def _score(ch: Dict[str, Any]) -> Tuple[int, int, int]:
            cat_match = 2 if ch.get("mistake_category") in repeated_cats[:2] else 0
            concept_match = 2 if ch.get("learning_concept") in weak_concepts[:2] else 0
            target_diff = (profile.get("difficulty_by_tech") or {}).get(
                ch["technology"], profile.get("recommended_difficulty", "beginner")
            )
            diff_match = 1 if ch.get("difficulty") == target_diff else 0
            return (
                cat_match + concept_match,
                diff_match,
                -DIFFICULTY_ORDER.index(ch.get("difficulty", "beginner")),
            )

        unsolved.sort(key=_score, reverse=True)
        recommended = store.public_challenge_summary(unsolved[0])

    # Build grounded, honest insight message from actual submission history
    improved = profile.get("improved_concepts") or []
    repeated = profile.get("repeated_mistakes") or []

    if profile["total_submissions"] == 0:
        insight = (
            "No debugging attempts recorded yet. Open a challenge below, inspect the buggy code, "
            "and submit your fix — your Debugging Intelligence will adapt to your real mistake patterns."
        )
    elif repeated:
        top = repeated[0]
        rec_title = recommended["title"] if recommended else "an adaptive challenge"
        matching_improved = next(
            (c for c in improved if c["concept"] == top["concept"]), None
        )
        if matching_improved:
            insight = (
                f"You made {top['label']} mistakes in {top['count']} submission"
                f"{'s' if top['count'] != 1 else ''}, and your recent attempts show improvement "
                f"({matching_improved['successful_fixes']} successful fix"
                f"{'es' if matching_improved['successful_fixes'] != 1 else ''}). "
                f"Your next recommended challenge ({rec_title}) builds on this momentum."
            )
        else:
            insight = (
                f"You have run into {top['label']} in {top['count']} submission"
                f"{'s' if top['count'] != 1 else ''} across {top['challenge_count']} challenge"
                f"{'s' if top['challenge_count'] != 1 else ''}. "
                f"Your next recommended challenge ({rec_title}) targets {top['concept'].replace('_', ' ')}."
            )
    elif improved:
        top_imp = improved[0]
        insight = (
            f"Great progress! You improved on {top_imp['label']} "
            f"({top_imp['successful_fixes']} successful fix"
            f"{'es' if top_imp['successful_fixes'] != 1 else ''}) and solved "
            f"{profile['challenges_solved']} challenge(s). "
            f"Your adaptive difficulty is set to {profile['recommended_difficulty'].title()}."
        )
    else:
        insight = (
            f"Strong work! You have solved {profile['challenges_solved']} debugging challenge"
            f"{'s' if profile['challenges_solved'] != 1 else ''} with an average of "
            f"{profile['average_attempts']} attempt(s) per challenge. "
            f"Your adaptive difficulty is set to {profile['recommended_difficulty'].title()}."
        )

    return {
        "student_id": student_id,
        "insight": insight,
        "challenges_solved": profile["challenges_solved"],
        "challenges_attempted": profile["challenges_attempted"],
        "total_submissions": profile["total_submissions"],
        "total_attempts": profile.get("total_attempts", profile["total_submissions"]),
        "average_attempts": profile["average_attempts"],
        "recommended_difficulty": profile["recommended_difficulty"],
        "difficulty_by_tech": profile["difficulty_by_tech"],
        "most_repeated_mistakes": repeated,
        "new_mistakes": profile.get("new_mistakes", []),
        "weakest_concepts": profile["weak_concepts"],
        "improved_concepts": improved,
        "strongest_concepts": profile["strong_concepts"],
        "concepts_requiring_revision": profile["concepts_requiring_revision"],
        "frequently_failed_tests": profile["frequently_failed_tests"],
        "hint_usage": profile.get(
            "hint_usage",
            {"total_hints_used": 0, "avg_hints_per_challenge": 0.0, "hints_by_concept": []},
        ),
        "improvement_trend": profile["improvement_trend"],
        "recommended_next_challenge": recommended,
        "groq_enabled": groq_client.is_configured(),
    }
