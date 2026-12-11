"""Weekly student progress analysis service."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, List

from app.debugging import groq_client
from app.mentor.ai_service import _snapshot_brief
from app.mentor.schemas import (
    StrengthWeaknessItem,
    StudentActivitySnapshot,
    WeeklyProgressReport,
)


async def generate_weekly_report(
    snapshot: StudentActivitySnapshot,
    strengths: List[StrengthWeaknessItem],
    weaknesses: List[StrengthWeaknessItem],
    career_goal: str,
) -> WeeklyProgressReport:
    now = datetime.now(timezone.utc)
    start = now - timedelta(days=7)
    period_label = f"{start.strftime('%b %d')} – {now.strftime('%b %d, %Y')}"

    consistency_score = min(100, round((snapshot.active_days_last_7 / 7) * 100))

    skills_improved = [s.title for s in strengths[:4]]
    weak_areas = [w.title for w in weaknesses[:4]]

    attention_areas: List[str] = []
    if snapshot.submissions_last_7_days == 0:
        attention_areas.append("No coding challenge submissions logged in the last 7 days.")
    if snapshot.completed_labs == 0 and snapshot.total_labs > 0:
        attention_areas.append(f"0 of {snapshot.total_labs} guided labs completed.")
    if snapshot.debug_weak_categories:
        attention_areas.append(
            "Recurring debugging friction in: " + ", ".join(c.replace("_", " ") for c in snapshot.debug_weak_categories[:2])
        )
    if snapshot.total_projects > 0 and snapshot.projects_completed == 0:
        attention_areas.append("No practical project milestones completed yet.")
    if not attention_areas:
        attention_areas.append("Maintain steady difficulty progression into Medium/Hard challenges.")

    next_week_goals: List[str] = []
    if weak_areas:
        next_week_goals.append(f"Resolve at least 2 challenges targeting {weak_areas[0]}.")
    else:
        next_week_goals.append("Complete 3 new coding challenges with >70% first-attempt accuracy.")
    if snapshot.completed_labs < snapshot.total_labs:
        next_week_goals.append("Finish 1 guided lab in your active track.")
    if snapshot.active_days_last_7 < 4:
        next_week_goals.append("Hit at least 4 active practice days next week.")
    else:
        next_week_goals.append("Keep your multi-day streak alive and explain 1 concept in Reverse Classroom.")

    headline = (
        f"{snapshot.solved_last_7_days} challenges solved across {snapshot.active_days_last_7} active days this week"
        if snapshot.submissions_last_7_days > 0
        else "Quiet week — ready to rebuild momentum"
    )
    narrative = (
        f"Over the past 7 days, you were active on {snapshot.active_days_last_7} day(s) with "
        f"{snapshot.submissions_last_7_days} submission(s) and {snapshot.solved_last_7_days} solved problem(s). "
        + (
            f"Your strongest areas are {', '.join(skills_improved[:2])}. "
            if skills_improved
            else ""
        )
        + (
            f"Priority focus for next week: {weak_areas[0]}."
            if weak_areas
            else f"Keep aligning your practice with your {career_goal} goal."
        )
    )
    ai_powered = False

    if groq_client.is_configured():
        prompt = (
            f"Career goal: {career_goal}\n"
            f"Student metrics: {_snapshot_brief(snapshot)}\n"
            f"Skills improved: {skills_improved}\n"
            f"Weak areas: {weak_areas}\n"
            "Write a meaningful, non-generic weekly progress synthesis in strict JSON with keys: "
            '"headline" (short punchy 1-line summary), '
            '"narrative" (2-3 sentences interpreting consistency, growth, and what to change next week), '
            '"next_week_goals" (array of 3 concrete, measurable goals grounded in their data).'
        )
        ai_res = await groq_client.chat_json(
            [
                {
                    "role": "system",
                    "content": "You are the Codyss(e)y AI Mentor. Never invent numbers or unrecorded achievements.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.35,
            max_tokens=600,
        )
        if ai_res:
            if ai_res.get("headline"):
                headline = str(ai_res["headline"]).strip()
                ai_powered = True
            if ai_res.get("narrative"):
                narrative = str(ai_res["narrative"]).strip()
                ai_powered = True
            if isinstance(ai_res.get("next_week_goals"), list) and ai_res["next_week_goals"]:
                next_week_goals = [str(g).strip() for g in ai_res["next_week_goals"][:4] if str(g).strip()]

    return WeeklyProgressReport(
        user_id=snapshot.user_id,
        period_label=period_label,
        ai_powered=ai_powered,
        headline=headline,
        consistency_score=consistency_score,
        active_days=snapshot.active_days_last_7,
        challenges_completed=snapshot.solved_last_7_days,
        submissions_count=snapshot.submissions_last_7_days,
        accuracy_percent=snapshot.accuracy_percent,
        skills_improved=skills_improved,
        weak_areas=weak_areas,
        achievements=snapshot.recent_achievements,
        areas_requiring_attention=attention_areas,
        next_week_goals=next_week_goals,
        narrative=narrative,
    )
