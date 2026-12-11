"""Student activity aggregator grounded strictly in actual platform data."""
from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from app.mentor.schemas import (
    AchievementSummary,
    LanguageUsage,
    StudentActivitySnapshot,
    TopicPerformance,
)


def _parse_dt(val: Any) -> Optional[datetime]:
    if val is None:
        return None
    if isinstance(val, datetime):
        return val if val.tzinfo else val.replace(tzinfo=timezone.utc)
    if isinstance(val, str):
        try:
            dt = datetime.fromisoformat(val.replace("Z", "+00:00"))
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except ValueError:
            return None
    return None


def _is_accepted(verdict: Any) -> bool:
    v = str(verdict or "").strip().lower()
    return v in {"accepted", "passed", "pass", "correct", "ok"}


async def aggregate_student_activity(
    db: Any, user: Dict[str, Any]
) -> Tuple[StudentActivitySnapshot, Dict[str, Any]]:
    """Aggregate all recorded student activity across Codyss(e)y collections.

    Returns (snapshot, raw_context) where raw_context holds catalog items
    (unsolved problems, incomplete labs, available projects, debug challenges)
    so downstream analyzers can link recommendations to real platform routes.
    """
    user_id = str(user.get("id") or "")
    progress = await db["user_progress"].find_one({"user_id": user_id}) or {}

    solved_ids = set(progress.get("solved_problem_ids") or [])
    completed_lab_ids = set(progress.get("completed_lab_ids") or [])
    completed_project_ids = set(progress.get("completed_project_ids") or [])

    all_labs = await db["labs"].find({}).sort("order", 1).to_list(length=100)
    all_problems = await db["coding_problems"].find({}).sort("number", 1).to_list(length=200)
    all_projects = await db["projects"].find({}).sort("order", 1).to_list(length=50)
    submissions = (
        await db["submissions"]
        .find({"user_id": user_id})
        .sort("created_at", -1)
        .to_list(length=500)
    )

    # Labs breakdown
    total_labs = len(all_labs) if all_labs else 0
    incomplete_labs = [l for l in all_labs if l.get("id") not in completed_lab_ids]
    incomplete_lab_titles = [str(l.get("title") or "Untitled Lab") for l in incomplete_labs[:6]]

    # Submissions & language/topic breakdown
    prob_lookup = {str(p.get("id")): p for p in all_problems if p.get("id")}
    lang_stats: Dict[str, Dict[str, int]] = defaultdict(lambda: {"total": 0, "accepted": 0})
    topic_stats: Dict[str, Dict[str, int]] = defaultdict(lambda: {"attempts": 0, "solved": 0, "failed": 0})

    accepted_count = 0
    failed_count = 0
    total_time_sec = 0
    solve_times: List[int] = []

    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)
    active_days_7 = set()
    subs_last_7 = 0
    solved_last_7_ids = set()

    for sub in submissions:
        verdict = sub.get("verdict")
        ok = _is_accepted(verdict)
        if ok:
            accepted_count += 1
        else:
            failed_count += 1

        lang = str(sub.get("language") or "unknown").strip() or "unknown"
        lang_stats[lang]["total"] += 1
        if ok:
            lang_stats[lang]["accepted"] += 1

        # Time spent if recorded on submission
        duration = int(sub.get("time_spent_seconds") or sub.get("duration_seconds") or 0)
        if duration > 0:
            total_time_sec += duration
            if ok:
                solve_times.append(duration)

        pid = str(sub.get("problem_id") or "")
        prob = prob_lookup.get(pid)
        if prob:
            for topic in prob.get("topics") or []:
                t = str(topic).strip()
                if not t:
                    continue
                topic_stats[t]["attempts"] += 1
                if ok:
                    topic_stats[t]["solved"] += 1
                else:
                    topic_stats[t]["failed"] += 1

        dt = _parse_dt(sub.get("created_at") or sub.get("timestamp"))
        if dt and dt >= week_ago:
            subs_last_7 += 1
            active_days_7.add(dt.date().isoformat())
            if ok and pid:
                solved_last_7_ids.add(pid)

    # Also include solved problems that might not have submission rows (e.g., seeded progress)
    for pid in solved_ids:
        prob = prob_lookup.get(str(pid))
        if prob:
            for topic in prob.get("topics") or []:
                t = str(topic).strip()
                if t and topic_stats[t]["attempts"] == 0:
                    topic_stats[t]["attempts"] += 1
                    topic_stats[t]["solved"] += 1

    # Debugging activity
    debug_subs = await db["debug_submissions"].find({"student_id": user_id}).to_list(length=200)
    debug_profile = await db["debug_profiles"].find_one({"student_id": user_id}) or {}
    debug_solved = sum(1 for d in debug_subs if d.get("passed") or _is_accepted(d.get("status")))
    debug_weak_cats: List[str] = []
    for cat, count in (debug_profile.get("mistake_counts") or {}).items():
        if isinstance(count, (int, float)) and count > 0:
            debug_weak_cats.append((str(cat), int(count)))
    debug_weak_cats.sort(key=lambda x: x[1], reverse=True)
    for d in debug_subs:
        dt = _parse_dt(d.get("timestamp") or d.get("created_at"))
        if dt and dt >= week_ago:
            active_days_7.add(dt.date().isoformat())

    # DevLabs activity
    devlab_attempts_docs = await db["devlab_attempts"].find({"user_id": user_id}).to_list(length=200)
    devlab_passed = sum(1 for a in devlab_attempts_docs if a.get("passed"))
    for a in devlab_attempts_docs:
        t_spent = int(a.get("duration_seconds") or 0)
        if t_spent > 0:
            total_time_sec += t_spent
        dt = _parse_dt(a.get("created_at") or a.get("timestamp"))
        if dt and dt >= week_ago:
            active_days_7.add(dt.date().isoformat())

    # Reverse Classroom activity
    rc_sessions = await db["reverse_classroom_sessions"].find({"student_id": user_id}).to_list(length=100)
    rc_scores = [
        float(s.get("overall_score") or s.get("score") or 0)
        for s in rc_sessions
        if s.get("overall_score") is not None or s.get("score") is not None
    ]
    rc_avg = round(sum(rc_scores) / len(rc_scores), 1) if rc_scores else 0.0
    for s in rc_sessions:
        dt = _parse_dt(s.get("updated_at") or s.get("created_at"))
        if dt and dt >= week_ago:
            active_days_7.add(dt.date().isoformat())

    # Projects breakdown
    in_progress_projects = [
        str(p.get("title") or "Project")
        for p in all_projects
        if p.get("id") not in completed_project_ids
    ][:4]

    # Achievements
    all_ach = await db["achievements"].find({}).to_list(length=50)
    ach_map = {str(a.get("id") or a.get("code") or a.get("_id") or ""): a for a in all_ach}
    unlocked_docs = await db["user_achievements"].find({"user_id": user_id}).to_list(length=50)
    recent_achievements: List[AchievementSummary] = []
    for u in unlocked_docs:
        aid = str(u.get("achievement_id") or "")
        meta = ach_map.get(aid, {})
        recent_achievements.append(
            AchievementSummary(
                id=aid,
                title=str(meta.get("title") or meta.get("name") or aid or "Achievement"),
                description=str(meta.get("description") or ""),
                icon=str(meta.get("icon") or "trophy"),
                xp_bonus=int(meta.get("xp_bonus") or meta.get("xp") or 0),
                unlocked_at=str(u.get("unlocked_at") or "") or None,
            )
        )

    total_subs = len(submissions)
    accuracy = round((accepted_count / total_subs) * 100, 1) if total_subs > 0 else 0.0
    avg_solve_time = round(sum(solve_times) / len(solve_times)) if solve_times else 0

    languages_used = [
        LanguageUsage(
            language=lang,
            submissions=st["total"],
            accepted=st["accepted"],
            accuracy_percent=round((st["accepted"] / st["total"]) * 100, 1) if st["total"] else 0.0,
        )
        for lang, st in sorted(lang_stats.items(), key=lambda x: x[1]["total"], reverse=True)
    ]

    topic_performance = [
        TopicPerformance(
            topic=topic,
            attempts=st["attempts"],
            solved=st["solved"],
            failed=st["failed"],
            accuracy_percent=round((st["solved"] / st["attempts"]) * 100, 1) if st["attempts"] else 0.0,
        )
        for topic, st in sorted(topic_stats.items(), key=lambda x: x[1]["attempts"], reverse=True)
    ]

    snapshot = StudentActivitySnapshot(
        user_id=user_id,
        username=str(user.get("username") or "student"),
        full_name=str(user.get("full_name") or user.get("username") or "Student"),
        level=int(progress.get("level", user.get("level", 1))),
        xp=int(progress.get("xp", user.get("xp", 0))),
        streak_days=int(progress.get("streak_days", user.get("streak_days", 0))),
        completed_labs=len(completed_lab_ids),
        total_labs=total_labs,
        incomplete_lab_titles=incomplete_lab_titles,
        problems_solved=len(solved_ids),
        total_problems=len(all_problems),
        total_submissions=total_subs,
        accepted_submissions=accepted_count,
        failed_submissions=failed_count,
        accuracy_percent=accuracy,
        total_time_spent_seconds=total_time_sec,
        avg_solve_time_seconds=avg_solve_time,
        languages_used=languages_used,
        topic_performance=topic_performance,
        projects_completed=len(completed_project_ids),
        total_projects=len(all_projects),
        in_progress_projects=in_progress_projects,
        debug_attempts=len(debug_subs),
        debug_solved=debug_solved,
        debug_weak_categories=[c for c, _ in debug_weak_cats[:4]],
        devlab_attempts=len(devlab_attempts_docs),
        devlab_passed=devlab_passed,
        reverse_classroom_sessions=len(rc_sessions),
        reverse_classroom_avg_score=rc_avg,
        active_days_last_7=len(active_days_7),
        submissions_last_7_days=subs_last_7,
        solved_last_7_days=len(solved_last_7_ids),
        recent_achievements=recent_achievements[:6],
    )

    unsolved_problems = [p for p in all_problems if p.get("id") not in solved_ids]
    incomplete_projects = [p for p in all_projects if p.get("id") not in completed_project_ids]
    raw_context = {
        "incomplete_labs": incomplete_labs,
        "unsolved_problems": unsolved_problems,
        "incomplete_projects": incomplete_projects,
        "all_labs": all_labs,
        "all_problems": all_problems,
        "all_projects": all_projects,
    }
    return snapshot, raw_context
