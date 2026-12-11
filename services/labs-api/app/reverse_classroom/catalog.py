"""Configurable subjects, topics, and AI student identity for Reverse Classroom."""
from __future__ import annotations

from typing import Any, Dict, List

AI_STUDENT_PROFILE: Dict[str, Any] = {
    "name": "Kabir",
    "role": "2nd-Year CS Student",
    "personality": (
        "Curious, friendly, slightly playful, occasionally confused or silly, "
        "respectful, and eager to understand how things actually work under the hood."
    ),
    "avatar_style": "kabir-student",
}

SUBJECT_CATEGORIES: List[Dict[str, Any]] = [
    {
        "id": "dsa",
        "name": "Data Structures and Algorithms",
        "description": "Core data structures, algorithmic thinking, complexity, and problem-solving patterns.",
        "topics": [
            "Arrays",
            "Strings",
            "Binary Search",
            "Sorting Algorithms",
            "Two Pointers",
            "Sliding Window",
            "Linked Lists",
            "Stacks",
            "Queues",
            "Trees",
            "Binary Search Trees",
            "Graphs",
            "Dynamic Programming",
            "Recursion",
            "Hashing",
        ],
    },
    {
        "id": "backend",
        "name": "Backend Development",
        "description": "Server-side architecture, APIs, middleware, authentication, and async execution.",
        "topics": [
            "Node.js",
            "Express.js",
            "HTTP lifecycle",
            "REST APIs",
            "Routing",
            "Middleware",
            "Controllers",
            "Authentication",
            "Authorization",
            "Async/Await",
            "Error Handling",
            "API Design",
            "CRUD Operations",
        ],
    },
    {
        "id": "database",
        "name": "Database Development",
        "description": "MongoDB data modeling, querying, aggregation pipelines, indexing, and optimization.",
        "topics": [
            "MongoDB Fundamentals",
            "Collections and Documents",
            "CRUD",
            "Filtering",
            "Aggregation Pipelines",
            "Indexing",
            "Schema Design",
            "Relationships",
            "Transactions",
            "Query Optimization",
        ],
    },
    {
        "id": "frontend",
        "name": "Frontend Development",
        "description": "Web fundamentals, DOM manipulation, React architecture, hooks, and rendering.",
        "topics": [
            "HTML",
            "CSS",
            "JavaScript",
            "DOM",
            "React",
            "Components",
            "Hooks",
            "State Management",
            "API Integration",
            "Rendering",
        ],
    },
]


def get_catalog_payload() -> Dict[str, Any]:
    return {
        "subjects": SUBJECT_CATEGORIES,
        "difficulties": ["beginner", "intermediate", "advanced"],
        "ai_student": AI_STUDENT_PROFILE,
    }


def normalize_topic_slug(text: str) -> str:
    return (
        text.strip()
        .lower()
        .replace("/", "_")
        .replace(".", "")
        .replace("-", "_")
        .replace(" ", "_")
    )
