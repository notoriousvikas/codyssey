"""Personalized, evolving Learning Roadmap service."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List

from app.debugging import groq_client
from app.mentor.ai_service import _snapshot_brief
from app.mentor.analyzer import _lab_route
from app.mentor.schemas import (
    LearningRoadmap,
    RoadmapStep,
    StrengthWeaknessItem,
    StudentActivitySnapshot,
)

DEFAULT_CAREER_GOAL = "Full Stack Developer"

GOAL_TRACKS: Dict[str, List[str]] = {
    "Full Stack Developer": [
        "TypeScript & Modern React Patterns",
        "REST APIs with FastAPI / Node",
        "MongoDB Data Modeling & Aggregation",
        "Authentication, Testing & Deployment",
    ],
    "Backend Engineer": [
        "FastAPI & Async Python",
        "Database Indexing & Query Optimization",
        "Authentication, Rate Limiting & Security",
        "Containerized Microservices & Sandboxing",
    ],
    "AI / ML Engineer": [
        "Python Data Structures & Vector Math",
        "LLM Prompting & Structured Outputs",
        "RAG Pipelines & Evaluation",
        "FastAPI Inference Services",
    ],
    "DSA & Competitive Coding": [
        "Arrays, Hashing & Two Pointers",
        "Trees, Graphs & BFS/DFS",
        "Dynamic Programming & Greedy",
        "Timed Arena & Edge-Case Debugging",
    ],
}


def _goal_technologies(goal: str) -> List[str]:
    for key, techs in GOAL_TRACKS.items():
        if key.lower() in goal.lower() or goal.lower() in key.lower():
            return techs
    return GOAL_TRACKS[DEFAULT_CAREER_GOAL]


async def get_or_generate_roadmap(
    db: Any,
    snapshot: StudentActivitySnapshot,
    raw_context: Dict[str, Any],
    strengths: List[StrengthWeaknessItem],
    weaknesses: List[StrengthWeaknessItem],
    career_goal: str | None = None,
) -> LearningRoadmap:
    user_id = snapshot.user_id
    existing = await db["mentor_roadmaps"].find_one({"user_id": user_id})
    goal = (career_goal or (existing or {}).get("career_goal") or DEFAULT_CAREER_GOAL).strip()

    strength_titles = [s.title for s in strengths] or ["Initial Platform Onboarding"]
    missing_fundamentals = [w.title for w in weaknesses] or (
        ["Core Problem-Solving Baseline"] if snapshot.problems_solved == 0 else []
    )
    next_techs = _goal_technologies(goal)

    unsolved_problems = raw_context.get("unsolved_problems") or []
    incomplete_labs = raw_context.get("incomplete_labs") or []
    incomplete_projects = raw_context.get("incomplete_projects") or []

    steps: List[RoadmapStep] = []

    # Step 1: Current strengths consolidation
    steps.append(
        RoadmapStep(
            id="rm_step_1",
            phase=1,
            title=f"Consolidate Strength: {strength_titles[0]}",
            category="strength",
            description=(
                f"Leverage your current foundation ({strength_titles[0]}) as the anchor for your {goal} path."
            ),
            why="Building on proven strengths keeps momentum high while tackling harder gaps.",
            status="completed" if snapshot.problems_solved >= 2 or snapshot.completed_labs >= 1 else "in_progress",
            route="/labs",
            target_label="View Labs",
        )
    )

    # Step 2: Address missing fundamental / weakness
    weak_target = missing_fundamentals[0] if missing_fundamentals else "Algorithmic Edge Cases"
    steps.append(
        RoadmapStep(
            id="rm_step_2",
            phase=2,
            title=f"Close Fundamental Gap: {weak_target}",
            category="fundamental",
            description=f"Targeted drills to eliminate recurring errors in {weak_target}.",
            why="Closing foundational gaps prevents compounding bugs in full-scale projects.",
            status="in_progress" if weaknesses else "completed",
            route="/arena/debugging" if snapshot.debug_weak_categories else "/arena/dsa",
            target_label="Practice Now",
        )
    )

    # Step 3: Next guided lab
    if incomplete_labs:
        lab = incomplete_labs[0]
        steps.append(
            RoadmapStep(
                id="rm_step_3",
                phase=3,
                title=f"Lab: {lab.get('title', next_techs[0])}",
                category="lab",
                description=f"Complete the guided lab to build hands-on fluency in {next_techs[0]}.",
                why=f"Labs bridge theory and production patterns needed for {goal}.",
                status="in_progress" if snapshot.completed_labs > 0 else "upcoming",
                route=_lab_route(lab),
                target_label="Open Lab",
            )
        )
    else:
        steps.append(
            RoadmapStep(
                id="rm_step_3",
                phase=3,
                title=f"Master: {next_techs[0]}",
                category="technology",
                description=f"All seeded labs complete—apply {next_techs[0]} in independent builds.",
                why=f"Core pillar for {goal}.",
                status="completed",
                route="/labs",
                target_label="Review Labs",
            )
        )

    # Step 4: Coding challenge
    if unsolved_problems:
        prob = unsolved_problems[0]
        slug = str(prob.get("slug") or "")
        steps.append(
            RoadmapStep(
                id="rm_step_4",
                phase=4,
                title=f"Challenge: {prob.get('title', 'DSA Problem')}",
                category="challenge",
                description=f"Solve {prob.get('title')} ({prob.get('difficulty', 'Medium')}) without solution spoilers.",
                why="Tests independent problem-solving speed and edge-case handling.",
                status="upcoming",
                route=f"/arena/dsa/{slug}" if slug else "/arena/dsa",
                target_label="Solve Challenge",
            )
        )

    # Step 5: Practical project
    if incomplete_projects:
        proj = incomplete_projects[0]
        steps.append(
            RoadmapStep(
                id="rm_step_5",
                phase=5,
                title=f"Capstone Project: {proj.get('title', 'Fullstack Build')}",
                category="project",
                description=f"Build and ship {proj.get('title')} to demonstrate end-to-end {goal} readiness.",
                why="Converts individual lab and challenge skills into verifiable portfolio proof.",
                status="upcoming",
                route="/labs/map/fullstack",
                target_label="Open Studio",
            )
        )

    # Step 6: Reverse classroom mastery verification
    steps.append(
        RoadmapStep(
            id="rm_step_6",
            phase=6,
            title="Explain & Verify Mastery",
            category="technology",
            description="Teach back core concepts in Reverse Classroom to prove deep architectural understanding.",
            why="Being able to explain trade-offs clearly is the hallmark of a senior-ready developer.",
            status="completed" if snapshot.reverse_classroom_avg_score >= 80 else "upcoming",
            route="/reverse-classroom",
            target_label="Reverse Classroom",
        )
    )

    completed_count = sum(1 for s in steps if s.status == "completed")
    progress_percent = round((completed_count / len(steps)) * 100) if steps else 0

    summary = (
        f"Evolving {goal} roadmap calibrated to your {snapshot.problems_solved} solved challenges, "
        f"{snapshot.completed_labs}/{snapshot.total_labs} labs, and current skill gaps."
    )
    ai_powered = False

    if groq_client.is_configured():
        prompt = (
            f"Career goal: {goal}\n"
            f"Student metrics: {_snapshot_brief(snapshot)}\n"
            f"Strengths: {strength_titles}\n"
            f"Missing fundamentals: {missing_fundamentals}\n"
            "Return strict JSON with keys: "
            '"summary" (2 concise sentences on how this roadmap bridges their current level to the career goal), '
            '"next_technologies" (array of 3-4 concise technology focus areas).'
        )
        ai_res = await groq_client.chat_json(
            [
                {
                    "role": "system",
                    "content": "You are the Codyss(e)y AI Mentor. Ground all roadmap advice in actual student data.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.35,
            max_tokens=500,
        )
        if ai_res:
            if ai_res.get("summary"):
                summary = str(ai_res["summary"]).strip()
                ai_powered = True
            if isinstance(ai_res.get("next_technologies"), list) and ai_res["next_technologies"]:
                next_techs = [str(t).strip() for t in ai_res["next_technologies"][:4] if str(t).strip()]

    roadmap = LearningRoadmap(
        user_id=user_id,
        career_goal=goal,
        summary=summary,
        ai_powered=ai_powered,
        progress_percent=progress_percent,
        current_strengths=strength_titles,
        missing_fundamentals=missing_fundamentals,
        next_technologies=next_techs,
        steps=steps,
        updated_at=datetime.now(timezone.utc).isoformat(),
    )

    await db["mentor_roadmaps"].update_one(
        {"user_id": user_id},
        {"$set": roadmap.model_dump()},
        upsert=True,
    )
    return roadmap
