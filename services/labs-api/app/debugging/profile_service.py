"""Persistent Mistake Memory & Student Learning Profile Service.

Maintains a live, MongoDB-backed learning profile (`debug_profiles`) computed
strictly from real submissions (`debug_submissions`) and hint usage
(`debug_hint_events` / `debug_workspaces`).

Key guarantees:
- Tracks per-concept `mistake_count`, `successful_fixes`, `last_seen`, and
  recent fix streak.
- Recognizes partial progress (fixing individual bugs even before all tests pass).
- Graduates concepts out of `weak_concepts` into `improved_concepts` /
  `strong_concepts` once the student consistently fixes them.
"""
from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from app.debugging import (
    analytics_service,
    difficulty_service,
    mistake_classifier,
    submission_service,
)
from app.debugging.taxonomy import category_meta


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _iso(ts: Any) -> str:
    return ts.isoformat() if hasattr(ts, "isoformat") else str(ts or _utc_now().isoformat())


async def classify_mistake(
    challenge: Dict[str, Any],
    submitted_files: Dict[str, str],
    eval_result: Dict[str, Any],
) -> Tuple[str, str]:
    """Backward-compatible wrapper returning primary (mistake_category, concept_involved)."""
    analysis = await mistake_classifier.analyze_submission_mistakes(
        challenge, submitted_files, eval_result
    )
    return analysis["primary_category"], analysis["primary_concept"]


async def record_submission(
    db: Any,
    student_id: str,
    challenge: Dict[str, Any],
    submitted_files: Dict[str, str],
    eval_result: Dict[str, Any],
    unchanged: bool = False,
    correlation_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Persist submission via `submission_service` and refresh student mistake memory."""
    doc = await submission_service.create_submission_record(
        db,
        student_id,
        challenge,
        submitted_files,
        eval_result,
        unchanged=unchanged,
        correlation_id=correlation_id,
    )
    await recompute_profile(db, student_id)
    return doc


async def recompute_profile(db: Any, student_id: str) -> Dict[str, Any]:
    """Recompute and persist the student's adaptive mistake memory from real submissions & hints."""
    submissions = (
        await db["debug_submissions"]
        .find({"student_id": student_id})
        .sort("timestamp", -1)
        .to_list(length=500)
    )

    by_challenge: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    mistake_counts: Counter[str] = Counter()
    mistake_fixes: Counter[str] = Counter()
    mistake_challenges: Dict[str, set] = defaultdict(set)
    mistake_last_seen: Dict[str, str] = {}

    # Per-concept chronological timeline (oldest -> newest) for recency/decay tracking
    concept_events: Dict[str, List[Tuple[bool, str]]] = defaultdict(list)
    failed_test_counter: Counter[str] = Counter()

    # Traverse chronologically oldest -> newest so streaks reflect the student's latest work
    for sub in reversed(submissions):
        cid = sub["challenge_id"]
        by_challenge[cid].append(sub)
        ts_str = _iso(sub.get("timestamp"))
        detected = sub.get("detected_mistakes") or []

        if detected:
            # Fine-grained per-bug tracking from 3-way comparison engine
            seen_concepts_this_sub = set()
            for m in detected:
                cat = m.get("category")
                concept = m.get("concept") or sub.get("concept_involved") or "general"
                fixed = bool(m.get("fixed"))

                if cat and cat != "none":
                    mistake_challenges[cat].add(cid)
                    mistake_last_seen[cat] = ts_str
                    if fixed:
                        mistake_fixes[cat] += 1
                    else:
                        mistake_counts[cat] += 1

                # Record one event per (submission, concept)
                if (concept, fixed) not in seen_concepts_this_sub:
                    concept_events[concept].append((fixed, ts_str))
                    seen_concepts_this_sub.add((concept, fixed))
        else:
            # Legacy fallback for older submissions without `detected_mistakes`
            concept = sub.get("concept_involved") or "general"
            if sub.get("solved"):
                concept_events[concept].append((True, ts_str))
            else:
                cat = sub.get("mistake_category")
                if cat and cat != "none":
                    mistake_counts[cat] += 1
                    mistake_challenges[cat].add(cid)
                    mistake_last_seen[cat] = ts_str
                concept_events[concept].append((False, ts_str))

        if not sub.get("solved"):
            for ft in sub.get("failed_test_cases") or []:
                name = ft.get("name") or ft.get("message") or ""
                if name:
                    failed_test_counter[name[:120]] += 1

    solved_ids = sorted(
        cid for cid, subs in by_challenge.items() if any(s.get("solved") for s in subs)
    )
    attempts_per_challenge = {cid: len(subs) for cid, subs in by_challenge.items()}
    solved_attempt_counts = [len(by_challenge[cid]) for cid in solved_ids]
    avg_attempts = (
        round(sum(solved_attempt_counts) / len(solved_attempt_counts), 2)
        if solved_attempt_counts
        else (round(len(submissions) / len(by_challenge), 2) if by_challenge else 0.0)
    )

    repeated_mistakes = []
    new_mistakes = []
    for cat, count in mistake_counts.most_common(12):
        meta = category_meta(cat)
        entry = {
            "category": cat,
            "label": meta["label"],
            "concept": meta["concept"],
            "severity": meta["severity"],
            "count": count,
            "fixed_count": mistake_fixes.get(cat, 0),
            "challenge_count": len(mistake_challenges[cat]),
            "last_seen": mistake_last_seen.get(cat, ""),
            "description": meta["description"],
        }
        repeated_mistakes.append(entry)
        if count == 1:
            new_mistakes.append(entry)
    repeated_mistakes = repeated_mistakes[:8]
    new_mistakes = new_mistakes[:5]

    # Build concept mastery with recency-aware graduation/decay
    concept_scores = []
    for concept, events in concept_events.items():
        fails = sum(1 for ok, _ in events if not ok)
        wins = sum(1 for ok, _ in events if ok)
        total = fails + wins
        mastery = round((wins / total) * 100) if total else 0
        last_seen = events[-1][1] if events else ""

        # Trailing consecutive successful fixes (recency signal)
        streak = 0
        for ok, _ in reversed(events):
            if ok:
                streak += 1
            else:
                break

        # A concept graduates from weakness once the student shows consistent recent fixes
        graduated = (streak >= 2) or (wins >= 2 and mastery >= 70)
        if graduated and fails > 0:
            status = "improved"
        elif wins > 0 and fails == 0:
            status = "strong"
        elif fails > 0 and wins > 0 and streak >= 1:
            status = "improving"
        else:
            status = "weak"

        concept_scores.append(
            {
                "concept": concept,
                "label": concept.replace("_", " ").title(),
                "mistake_count": fails,
                "successful_fixes": wins,
                "failures": fails,
                "successes": wins,
                "mastery_pct": mastery,
                "recent_fix_streak": streak,
                "status": status,
                "last_seen": last_seen,
            }
        )

    # Weak concepts: only concepts that still need practice (graduated concepts decay out!)
    weak_concepts = sorted(
        [
            c
            for c in concept_scores
            if c["mistake_count"] > 0 and c["status"] in ("weak", "improving") and c["mastery_pct"] < 70
        ],
        key=lambda c: (-c["mistake_count"], c["mastery_pct"]),
    )[:6]

    improved_concepts = sorted(
        [
            c
            for c in concept_scores
            if c["mistake_count"] > 0 and c["successful_fixes"] > 0
        ],
        key=lambda c: (-c["recent_fix_streak"], -c["successful_fixes"]),
    )[:6]

    strong_concepts = sorted(
        [
            c
            for c in concept_scores
            if c["successful_fixes"] > 0 and (c["status"] in ("strong", "improved") or c["mastery_pct"] >= 50)
        ],
        key=lambda c: (-c["mastery_pct"], -c["successful_fixes"]),
    )[:6]

    concepts_requiring_revision = [c["concept"] for c in weak_concepts[:4]]

    frequently_failed_tests = [
        {"test_name": name, "count": count} for name, count in failed_test_counter.most_common(6)
    ]

    # Hint usage analytics from `debug_hint_events` (fallback to `debug_workspaces`)
    hint_events = (
        await db["debug_hint_events"]
        .find({"student_id": student_id})
        .to_list(length=500)
    )
    hints_by_concept_counter: Counter[str] = Counter()
    hint_challenges: set = set()
    if hint_events:
        for ev in hint_events:
            hints_by_concept_counter[ev.get("concept") or "general"] += 1
            if ev.get("challenge_id"):
                hint_challenges.add(ev["challenge_id"])
        total_hints = len(hint_events)
    else:
        workspaces = (
            await db["debug_workspaces"]
            .find({"student_id": student_id})
            .to_list(length=200)
        )
        total_hints = 0
        for w in workspaces:
            hlist = w.get("hints_given") or []
            if hlist:
                total_hints += len(hlist)
                hint_challenges.add(w.get("challenge_id", ""))

    denom_challenges = max(len(by_challenge), len(hint_challenges), 1)
    hint_usage = {
        "total_hints_used": total_hints,
        "avg_hints_per_challenge": round(total_hints / denom_challenges, 2) if total_hints else 0.0,
        "hints_by_concept": [
            {
                "concept": c,
                "label": c.replace("_", " ").title(),
                "count": n,
            }
            for c, n in hints_by_concept_counter.most_common(6)
        ],
    }

    # Improvement trend: chronological buckets (up to last 20 submissions)
    chrono = list(reversed(submissions[:20]))
    improvement_trend = []
    running_wins = 0
    for idx, sub in enumerate(chrono, start=1):
        if sub.get("solved"):
            running_wins += 1
        improvement_trend.append(
            {
                "index": idx,
                "challenge_id": sub["challenge_id"],
                "challenge_title": sub.get("challenge_title", sub["challenge_id"]),
                "solved": bool(sub.get("solved")),
                "pass_ratio": round(
                    sub.get("passed_count", 0) / max(1, sub.get("total_tests", 1)), 2
                ),
                "cumulative_solve_rate": round((running_wins / idx) * 100),
                "timestamp": _iso(sub.get("timestamp")),
            }
        )

    difficulty_by_tech = difficulty_service.compute_difficulty_by_tech(submissions)
    overall_level = difficulty_service.compute_recommended_difficulty(submissions, None)

    profile = {
        "student_id": student_id,
        "total_attempts": len(submissions),
        "total_submissions": len(submissions),
        "challenges_attempted": len(by_challenge),
        "challenges_solved": len(solved_ids),
        "solved_challenge_ids": solved_ids,
        "average_attempts": avg_attempts,
        "attempts_per_challenge": attempts_per_challenge,
        "repeated_mistakes": repeated_mistakes,
        "new_mistakes": new_mistakes,
        "weak_concepts": weak_concepts,
        "improved_concepts": improved_concepts,
        "strong_concepts": strong_concepts,
        "concepts_requiring_revision": concepts_requiring_revision,
        "frequently_failed_tests": frequently_failed_tests,
        "hint_usage": hint_usage,
        "improvement_trend": improvement_trend,
        "recommended_difficulty": overall_level,
        "difficulty_by_tech": difficulty_by_tech,
        "updated_at": _utc_now(),
    }

    await db["debug_profiles"].update_one(
        {"student_id": student_id}, {"$set": profile}, upsert=True
    )
    return profile


async def get_profile(db: Any, student_id: str) -> Dict[str, Any]:
    existing = await db["debug_profiles"].find_one({"student_id": student_id})
    if existing:
        existing.pop("_id", None)
        return existing
    return await recompute_profile(db, student_id)


async def get_relevant_student_memory(
    db: Any,
    student_id: str,
    technology: str,
) -> Dict[str, Any]:
    """Return ONLY relevant mistakes & weak/improved concepts for Groq prompt personalization."""
    profile = await get_profile(db, student_id)
    return {
        "recommended_difficulty": difficulty_service.resolve_target_difficulty(profile, technology),
        "weak_concepts": (profile.get("weak_concepts") or [])[:4],
        "improved_concepts": (profile.get("improved_concepts") or [])[:3],
        "repeated_mistakes": (profile.get("repeated_mistakes") or [])[:4],
        "challenges_solved": profile.get("challenges_solved", 0),
        "solved_challenge_ids": profile.get("solved_challenge_ids", []),
    }


async def build_intelligence_dashboard(
    db: Any,
    student_id: str,
    technology: Optional[str] = None,
) -> Dict[str, Any]:
    profile = await get_profile(db, student_id)
    return await analytics_service.build_intelligence_dashboard(
        db, student_id, profile, technology=technology
    )
