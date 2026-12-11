from typing import Any, Dict, List
from app.schemas.dashboard import (
    ContinueLearningItem,
    DashboardResponse,
    LabCategorySummary,
    LearningPathSummary,
    RecentAttemptItem,
    RecommendedChallengeItem,
    StudentStats,
)


async def get_dashboard_data(db: Any, user: Dict[str, Any]) -> DashboardResponse:
    user_id = user["id"]
    progress = await db["user_progress"].find_one({"user_id": user_id}) or {}
    solved_ids = set(progress.get("solved_problem_ids", []))
    completed_labs = set(progress.get("completed_lab_ids", []))
    completed_projects = set(progress.get("completed_project_ids", []))

    total_problems = await db["coding_problems"].count_documents({})
    total_projects = max(await db["projects"].count_documents({}), 10)
    total_labs = max(await db["labs"].count_documents({}), 24)

    problems_solved = len(solved_ids)
    projects_completed = len(completed_projects)
    lab_completion_percent = (
        round((len(completed_labs) / total_labs) * 100) if total_labs else 0
    )
    overall_progress = min(
        100,
        round(
            (
                (problems_solved / max(total_problems, 1)) * 0.45
                + (len(completed_labs) / total_labs) * 0.35
                + (projects_completed / total_projects) * 0.20
            )
            * 100
        ),
    )

    xp = progress.get("xp", user.get("xp", 0))
    level = progress.get("level", user.get("level", 1))
    next_level_xp = level * 250

    stats = StudentStats(
        overall_progress_percent=overall_progress,
        current_streak_days=progress.get("streak_days", user.get("streak_days", 1)),
        problems_solved=problems_solved,
        total_problems=total_problems,
        projects_completed=projects_completed,
        total_projects=total_projects,
        lab_completion_percent=lab_completion_percent,
        xp=xp,
        level=level,
        next_level_xp=next_level_xp,
    )

    # Recommended challenges: unsolved problems prioritizing daily challenge & medium/easy progression
    all_problems = await db["coding_problems"].find({}).sort("number", 1).to_list(length=50)
    recommended: List[RecommendedChallengeItem] = []
    for p in all_problems:
        if p["id"] not in solved_ids:
            reason = (
                "Today's Daily Challenge"
                if p.get("is_daily_challenge")
                else f"Builds {p['topics'][0]} mastery"
            )
            recommended.append(
                RecommendedChallengeItem(
                    id=p["id"],
                    slug=p["slug"],
                    title=p["title"],
                    difficulty=p["difficulty"],
                    topics=p["topics"],
                    xp_reward=p.get("xp_reward", 50),
                    reason=reason,
                )
            )
        if len(recommended) >= 4:
            break

    # Recently attempted from submissions
    recent_subs = (
        await db["submissions"]
        .find({"user_id": user_id})
        .sort("created_at", -1)
        .limit(5)
        .to_list(length=5)
    )
    prob_lookup = {p["id"]: p for p in all_problems}
    recently_attempted: List[RecentAttemptItem] = []
    for s in recent_subs:
        p = prob_lookup.get(s["problem_id"])
        if p:
            recently_attempted.append(
                RecentAttemptItem(
                    problem_id=p["id"],
                    slug=p["slug"],
                    title=p["title"],
                    difficulty=p["difficulty"],
                    verdict=s["verdict"],
                    language=s["language"],
                    attempted_at=s["created_at"].isoformat()
                    if hasattr(s["created_at"], "isoformat")
                    else str(s["created_at"]),
                )
            )

    # Continue learning item
    continue_item = ContinueLearningItem(
        title=recommended[0].title if recommended else "Two Sum",
        category="Coding Arena",
        subtitle=recommended[0].reason if recommended else "Algorithms & Data Structures",
        progress_percent=max(12, overall_progress),
        route=f"/arena/{recommended[0].slug}" if recommended else "/arena",
    )

    lab_categories = [
        LabCategorySummary(
            id="cat_arena",
            slug="arena",
            name="Coding Arena",
            tagline="Algorithmic mastery & live judge",
            description="Solve curated DSA challenges with multi-language Monaco workspace, custom inputs, and isolated test evaluation.",
            accent_color="#6366f1",
            total_modules=total_problems,
            completed_modules=problems_solved,
            status="active",
            route="/arena",
        ),
        LabCategorySummary(
            id="cat_studio",
            slug="studio",
            name="Project Studio",
            tagline="Multi-file real-world apps",
            description="Build production React & full-stack applications in a multi-file browser IDE with live preview and rubric scoring.",
            accent_color="#0ea5e9",
            total_modules=total_projects,
            completed_modules=projects_completed,
            status="active",
            route="/studio",
        ),
        LabCategorySummary(
            id="cat_frontend",
            slug="frontend",
            name="Frontend Labs",
            tagline="HTML, CSS, JS & React",
            description="Master semantic markup, Flexbox/Grid, async JavaScript, and React hooks with live interactive previews.",
            accent_color="#10b981",
            total_modules=12,
            completed_modules=3,
            status="active",
            route="/labs/frontend",
        ),
        LabCategorySummary(
            id="cat_backend",
            slug="backend",
            name="Backend Labs",
            tagline="FastAPI, Express, Auth & APIs",
            description="Write REST endpoints, JWT middleware, and WebSockets with an integrated HTTP request tester.",
            accent_color="#f59e0b",
            total_modules=10,
            completed_modules=1,
            status="active",
            route="/labs/backend",
        ),
        LabCategorySummary(
            id="cat_database",
            slug="database",
            name="Database Labs",
            tagline="MongoDB, SQL, PostgreSQL & Redis",
            description="Execute queries, aggregation pipelines, joins, and indexing experiments against isolated lab databases.",
            accent_color="#ec4899",
            total_modules=10,
            completed_modules=1,
            status="active",
            route="/labs/database",
        ),
        LabCategorySummary(
            id="cat_cs",
            slug="cs",
            name="Computer Science Labs",
            tagline="OS, Networks, DSA & DBMS sims",
            description="Interactive visual simulations for CPU scheduling, sorting algorithms, memory allocation, and packet flow.",
            accent_color="#8b5cf6",
            total_modules=8,
            completed_modules=1,
            status="active",
            route="/labs/cs",
        ),
        LabCategorySummary(
            id="cat_aiml",
            slug="aiml",
            name="AI/ML Labs",
            tagline="NumPy, Pandas, Neural Nets",
            description="Notebook-style interactive labs for data pipelines, model training, NLP, and computer vision.",
            accent_color="#14b8a6",
            total_modules=9,
            completed_modules=0,
            status="active",
            route="/labs/aiml",
        ),
        LabCategorySummary(
            id="cat_playground",
            slug="playground",
            name="Playground",
            tagline="Instant multi-language sandbox",
            description="Experiment freely in Python, JavaScript, Java, or C++ with zero setup and instant execution.",
            accent_color="#64748b",
            total_modules=4,
            completed_modules=1,
            status="active",
            route="/playground",
        ),
    ]

    learning_paths = [
        LearningPathSummary(
            id="path_dsa",
            title="Algorithms & Data Structures Track",
            subtitle="Arrays, Hash Maps, Sliding Window, Trees, Graphs & DP",
            category="Coding Arena",
            progress_percent=round((problems_solved / max(total_problems, 1)) * 100),
            completed_steps=problems_solved,
            total_steps=total_problems,
            estimated_hours=28,
            next_item_title=recommended[0].title if recommended else "All Complete",
            next_item_route=f"/arena/{recommended[0].slug}" if recommended else "/arena",
        ),
        LearningPathSummary(
            id="path_fullstack",
            title="Modern Full-Stack Engineer",
            subtitle="React UI, FastAPI REST Services, JWT Auth & MongoDB",
            category="Project Studio + Backend",
            progress_percent=18,
            completed_steps=4,
            total_steps=22,
            estimated_hours=40,
            next_item_title="Explore Project Studio",
            next_item_route="/studio",
        ),
        LearningPathSummary(
            id="path_systems",
            title="Systems & Databases Deep Dive",
            subtitle="OS Scheduling, Indexing, Aggregation & Caching",
            category="CS + Database Labs",
            progress_percent=12,
            completed_steps=2,
            total_steps=16,
            estimated_hours=20,
            next_item_title="Explore CS Labs",
            next_item_route="/labs/cs",
        ),
    ]

    return DashboardResponse(
        student_name=user["full_name"],
        username=user["username"],
        avatar_initials=user.get("avatar_initials", "ST"),
        stats=stats,
        continue_learning=continue_item,
        recommended_challenges=recommended,
        recently_attempted=recently_attempted,
        learning_paths=learning_paths,
        lab_categories=lab_categories,
    )
