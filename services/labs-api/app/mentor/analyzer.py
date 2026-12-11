"""Deterministic performance analysis, weakness identification, and recommendations."""
from __future__ import annotations

from typing import Any, Dict, List, Tuple

from app.mentor.schemas import (
    MentorInsight,
    MentorRecommendation,
    StrengthWeaknessItem,
    StudentActivitySnapshot,
)


def _lab_route(lab: Dict[str, Any]) -> str:
    category = str(lab.get("category") or lab.get("track") or "").lower()
    if "frontend" in category or "react" in category or "js" in category:
        return "/labs/map/frontend"
    if "database" in category or "mongo" in category or "sql" in category:
        return "/labs/database"
    if "fullstack" in category or "project" in category:
        return "/labs/map/fullstack"
    return "/labs/map/backend"


def analyze_strengths_and_weaknesses(
    snapshot: StudentActivitySnapshot,
) -> Tuple[List[StrengthWeaknessItem], List[StrengthWeaknessItem]]:
    strengths: List[StrengthWeaknessItem] = []
    weaknesses: List[StrengthWeaknessItem] = []

    # Topic-based strengths and weaknesses
    for tp in snapshot.topic_performance:
        if tp.attempts >= 1 and tp.accuracy_percent >= 65.0 and tp.solved > 0:
            strengths.append(
                StrengthWeaknessItem(
                    title=tp.topic,
                    kind="strength",
                    evidence=f"{tp.solved} solved out of {tp.attempts} attempts ({tp.accuracy_percent}% pass rate)",
                    metric_label=f"{tp.accuracy_percent}% accuracy",
                    score_percent=tp.accuracy_percent,
                )
            )
        elif tp.attempts >= 1 and (tp.accuracy_percent < 55.0 or tp.failed >= 2):
            weaknesses.append(
                StrengthWeaknessItem(
                    title=tp.topic,
                    kind="weakness",
                    evidence=f"{tp.failed} failed out of {tp.attempts} attempts ({tp.accuracy_percent}% pass rate)",
                    metric_label=f"{tp.failed} failed attempts",
                    score_percent=tp.accuracy_percent,
                )
            )

    # Language strengths
    for lang in snapshot.languages_used:
        if lang.submissions >= 2 and lang.accuracy_percent >= 65.0:
            strengths.append(
                StrengthWeaknessItem(
                    title=f"{lang.language.capitalize()} Fluency",
                    kind="strength",
                    evidence=f"{lang.accepted}/{lang.submissions} accepted submissions in {lang.language}",
                    metric_label=f"{lang.accuracy_percent}% pass rate",
                    score_percent=lang.accuracy_percent,
                )
            )
        elif lang.submissions >= 2 and lang.accuracy_percent < 45.0:
            weaknesses.append(
                StrengthWeaknessItem(
                    title=f"{lang.language.capitalize()} Execution",
                    kind="weakness",
                    evidence=f"Only {lang.accepted}/{lang.submissions} accepted in {lang.language}",
                    metric_label=f"{lang.accuracy_percent}% pass rate",
                    score_percent=lang.accuracy_percent,
                )
            )

    # Debugging mistake categories
    for cat in snapshot.debug_weak_categories[:2]:
        label = cat.replace("_", " ").title()
        weaknesses.append(
            StrengthWeaknessItem(
                title=f"Debugging: {label}",
                kind="weakness",
                evidence=f"Recurring {label.lower()} mistakes logged in Debugging Arena",
                metric_label="Recurring pattern",
                score_percent=35.0,
            )
        )

    # Reverse classroom conceptual strength
    if snapshot.reverse_classroom_sessions > 0 and snapshot.reverse_classroom_avg_score >= 70.0:
        strengths.append(
            StrengthWeaknessItem(
                title="Conceptual Explanation",
                kind="strength",
                evidence=f"Averaged {snapshot.reverse_classroom_avg_score}% across {snapshot.reverse_classroom_sessions} Reverse Classroom sessions",
                metric_label=f"{snapshot.reverse_classroom_avg_score}% avg",
                score_percent=snapshot.reverse_classroom_avg_score,
            )
        )

    # Lab/project follow-through
    if snapshot.total_labs > 0 and snapshot.completed_labs == 0:
        weaknesses.append(
            StrengthWeaknessItem(
                title="Hands-on Lab Completion",
                kind="weakness",
                evidence=f"0 of {snapshot.total_labs} guided labs completed so far",
                metric_label="0% labs done",
                score_percent=0.0,
            )
        )
    elif snapshot.total_labs > 0 and (snapshot.completed_labs / snapshot.total_labs) >= 0.5:
        pct = round((snapshot.completed_labs / snapshot.total_labs) * 100, 1)
        strengths.append(
            StrengthWeaknessItem(
                title="Guided Lab Execution",
                kind="strength",
                evidence=f"Completed {snapshot.completed_labs} of {snapshot.total_labs} platform labs",
                metric_label=f"{pct}% complete",
                score_percent=pct,
            )
        )

    return strengths[:5], weaknesses[:5]


def generate_deterministic_insights(
    snapshot: StudentActivitySnapshot,
    strengths: List[StrengthWeaknessItem],
    weaknesses: List[StrengthWeaknessItem],
) -> List[MentorInsight]:
    insights: List[MentorInsight] = []

    if snapshot.total_submissions == 0 and snapshot.completed_labs == 0 and snapshot.debug_attempts == 0:
        insights.append(
            MentorInsight(
                id="ins_baseline",
                title="Ready for your first baseline signal",
                detail=(
                    "You have not recorded coding submissions or lab completions yet. "
                    "Complete one guided lab or coding challenge so I can calibrate your strengths and skill gaps."
                ),
                category="practice",
                sentiment="neutral",
                evidence="0 recorded submissions, 0 labs completed",
            )
        )
        return insights

    if snapshot.languages_used:
        top_lang = snapshot.languages_used[0]
        if top_lang.accuracy_percent >= 60:
            insights.append(
                MentorInsight(
                    id="ins_lang_strong",
                    title=f"Your {top_lang.language} fundamentals are gaining traction",
                    detail=(
                        f"You have {top_lang.accepted} accepted solutions out of {top_lang.submissions} "
                        f"submissions in {top_lang.language} ({top_lang.accuracy_percent}% pass rate)."
                    ),
                    category="progress",
                    sentiment="positive",
                    evidence=f"{top_lang.accepted}/{top_lang.submissions} in {top_lang.language}",
                )
            )

    if weaknesses:
        w = weaknesses[0]
        insights.append(
            MentorInsight(
                id="ins_weak_focus",
                title=f"Recurring friction in {w.title}",
                detail=f"{w.evidence}. Focused practice here will unlock faster progress across upcoming challenges.",
                category="weakness",
                sentiment="warning",
                evidence=w.evidence,
            )
        )

    if snapshot.reverse_classroom_sessions > 0 and snapshot.problems_solved < 3:
        insights.append(
            MentorInsight(
                id="ins_concept_vs_practice",
                title="Strong conceptual grasp, needs more coding reps",
                detail=(
                    f"You completed {snapshot.reverse_classroom_sessions} Reverse Classroom session(s) "
                    f"(avg {snapshot.reverse_classroom_avg_score}%), but have only {snapshot.problems_solved} solved coding problems."
                ),
                category="practice",
                sentiment="neutral",
                evidence=f"{snapshot.reverse_classroom_sessions} RC sessions vs {snapshot.problems_solved} solved problems",
            )
        )

    if snapshot.total_projects > 0 and snapshot.projects_completed < snapshot.total_projects:
        insights.append(
            MentorInsight(
                id="ins_projects",
                title="Project milestones still open",
                detail=(
                    f"You have completed {snapshot.projects_completed} of {snapshot.total_projects} practical projects. "
                    "Finishing an end-to-end project will consolidate your lab and challenge skills."
                ),
                category="project",
                sentiment="neutral",
                evidence=f"{snapshot.projects_completed}/{snapshot.total_projects} projects completed",
            )
        )

    if snapshot.active_days_last_7 >= 4 or snapshot.streak_days >= 3:
        insights.append(
            MentorInsight(
                id="ins_consistency",
                title="Consistent learning momentum",
                detail=f"You are on a {snapshot.streak_days}-day streak with {snapshot.active_days_last_7} active day(s) in the last week.",
                category="consistency",
                sentiment="positive",
                evidence=f"{snapshot.streak_days}d streak, {snapshot.active_days_last_7}/7 active days",
            )
        )
    elif snapshot.submissions_last_7_days == 0:
        insights.append(
            MentorInsight(
                id="ins_consistency_low",
                title="Activity has paused this week",
                detail="No coding submissions were recorded in the last 7 days. Even one 20-minute challenge keeps recall sharp.",
                category="consistency",
                sentiment="warning",
                evidence="0 submissions in last 7 days",
            )
        )

    return insights[:5]


def generate_deterministic_recommendations(
    snapshot: StudentActivitySnapshot,
    raw_context: Dict[str, Any],
    weaknesses: List[StrengthWeaknessItem],
    career_goal: str,
) -> List[MentorRecommendation]:
    recs: List[MentorRecommendation] = []
    unsolved_problems: List[Dict[str, Any]] = raw_context.get("unsolved_problems") or []
    incomplete_labs: List[Dict[str, Any]] = raw_context.get("incomplete_labs") or []
    incomplete_projects: List[Dict[str, Any]] = raw_context.get("incomplete_projects") or []

    weak_topics = {w.title.lower() for w in weaknesses}

    # 1. Recommend a challenge targeting a weak topic, or the next unsolved challenge
    targeted_problem = None
    for p in unsolved_problems:
        topics = [str(t).lower() for t in (p.get("topics") or [])]
        if any(wt in t or t in wt for wt in weak_topics for t in topics):
            targeted_problem = p
            break
    if not targeted_problem and unsolved_problems:
        targeted_problem = unsolved_problems[0]

    if targeted_problem:
        slug = str(targeted_problem.get("slug") or "")
        topics = ", ".join(targeted_problem.get("topics") or ["Problem Solving"])
        why = (
            f"Targets your weak area ({topics}) with a {targeted_problem.get('difficulty', 'Medium')} challenge."
            if weak_topics
            else f"Next unsolved challenge in your progression ({topics})."
        )
        recs.append(
            MentorRecommendation(
                id=f"rec_prob_{targeted_problem.get('id', slug)}",
                title=f"Solve: {targeted_problem.get('title', 'Coding Challenge')}",
                category="challenge",
                why_recommended=why,
                action_label="Open Challenge",
                route=f"/arena/dsa/{slug}" if slug else "/arena/dsa",
                target_id=str(targeted_problem.get("id") or slug),
                priority="high",
            )
        )

    # 2. Recommend an incomplete lab
    if incomplete_labs:
        lab = incomplete_labs[0]
        recs.append(
            MentorRecommendation(
                id=f"rec_lab_{lab.get('id', 'next')}",
                title=f"Complete Lab: {lab.get('title', 'Guided Lab')}",
                category="lab",
                why_recommended=(
                    f"You have {snapshot.completed_labs}/{snapshot.total_labs} labs completed. "
                    "This guided lab builds hands-on muscle memory."
                ),
                action_label="Launch Lab",
                route=_lab_route(lab),
                target_id=str(lab.get("id") or ""),
                priority="high" if snapshot.completed_labs == 0 else "medium",
            )
        )

    # 3. Recommend Debugging Arena if debug weak categories exist or no debug attempts
    if snapshot.debug_weak_categories:
        cat_label = snapshot.debug_weak_categories[0].replace("_", " ").title()
        recs.append(
            MentorRecommendation(
                id="rec_debug_weak",
                title=f"Practice {cat_label} Debugging",
                category="concept",
                why_recommended=(
                    f"Your debugging logs show recurring {cat_label.lower()} issues. "
                    "Targeted debugging drills sharpen root-cause diagnosis."
                ),
                action_label="Enter Debugging Arena",
                route="/arena/debugging",
                priority="high",
            )
        )
    elif snapshot.debug_attempts == 0:
        recs.append(
            MentorRecommendation(
                id="rec_debug_start",
                title="Try a Real-World Debugging Drill",
                category="concept",
                why_recommended="You haven't logged any debugging arena attempts yet—reading and fixing broken code accelerates production readiness.",
                action_label="Open Debugging Arena",
                route="/arena/debugging",
                priority="medium",
            )
        )

    # 4. Recommend an incomplete practical project
    if incomplete_projects:
        proj = incomplete_projects[0]
        recs.append(
            MentorRecommendation(
                id=f"rec_proj_{proj.get('id', 'next')}",
                title=f"Build Project: {proj.get('title', 'Fullstack Project')}",
                category="project",
                why_recommended=(
                    f"Directly supports your goal ({career_goal}) by turning isolated concepts into a portfolio-ready build."
                ),
                action_label="Open Project Studio",
                route="/labs/map/fullstack",
                target_id=str(proj.get("id") or ""),
                priority="medium",
            )
        )

    # 5. Recommend Reverse Classroom if low conceptual check
    if snapshot.reverse_classroom_sessions == 0:
        recs.append(
            MentorRecommendation(
                id="rec_rc",
                title="Validate Concepts in Reverse Classroom",
                category="career",
                why_recommended="Explaining a concept out loud exposes hidden gaps faster than passive reading and prepares you for technical interviews.",
                action_label="Start Reverse Classroom",
                route="/reverse-classroom",
                priority="low",
            )
        )

    return recs[:5]
