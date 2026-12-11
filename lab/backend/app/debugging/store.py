"""MongoDB persistence helpers for debugging challenges and student workspaces."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.debugging.catalog import CURATED_CHALLENGES
from app.debugging.taxonomy import TECHNOLOGIES


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


async def seed_debugging_challenges(db: Any) -> int:
    """Upsert curated debugging challenges into `debug_challenges` (idempotent)."""
    inserted = 0
    for ch in CURATED_CHALLENGES:
        existing = await db["debug_challenges"].find_one({"id": ch["id"]})
        if not existing:
            doc = {
                **ch,
                "created_at": utc_now(),
                "verified": True,
                "source": "curated",
                "version": ch.get("version", "1.0.0"),
            }
            await db["debug_challenges"].insert_one(doc)
            inserted += 1
        elif not existing.get("introduced_bugs") and ch.get("introduced_bugs"):
            await db["debug_challenges"].update_one(
                {"id": ch["id"]},
                {
                    "$set": {
                        "scenario": ch.get("scenario", ch["problem_description"]),
                        "topic": ch.get("topic", ch["learning_concept"]),
                        "version": ch.get("version", "1.0.0"),
                        "introduced_bugs": ch.get("introduced_bugs", []),
                        "bug_explanations": ch.get("bug_explanations", []),
                    }
                },
            )
    # Seed RAG knowledge base alongside curated challenges
    from app.debugging import rag_service

    await rag_service.seed_knowledge_base(db)
    return inserted


async def list_challenges(
    db: Any,
    technology: Optional[str] = None,
    difficulty: Optional[str] = None,
) -> List[Dict[str, Any]]:
    filt: Dict[str, Any] = {"verified": True}
    if technology and technology in TECHNOLOGIES:
        filt["technology"] = technology
    if difficulty:
        filt["difficulty"] = difficulty.lower()
    docs = await db["debug_challenges"].find(filt).to_list(length=200)
    return docs


async def get_challenge(db: Any, challenge_id: str) -> Optional[Dict[str, Any]]:
    return await db["debug_challenges"].find_one({"id": challenge_id, "verified": True})


async def save_generated_challenge(db: Any, challenge: Dict[str, Any]) -> Dict[str, Any]:
    doc = {
        **challenge,
        "created_at": utc_now(),
        "verified": True,
        "source": "ai_generated",
    }
    await db["debug_challenges"].update_one({"id": doc["id"]}, {"$set": doc}, upsert=True)
    return doc


async def get_workspace(db: Any, student_id: str, challenge_id: str) -> Optional[Dict[str, Any]]:
    return await db["debug_workspaces"].find_one(
        {"student_id": student_id, "challenge_id": challenge_id}
    )


async def save_workspace(
    db: Any,
    student_id: str,
    challenge_id: str,
    files: Dict[str, str],
    hint_level: Optional[int] = None,
    revealed_review: Optional[bool] = None,
) -> Dict[str, Any]:
    existing = await get_workspace(db, student_id, challenge_id) or {
        "student_id": student_id,
        "challenge_id": challenge_id,
        "hint_level": 0,
        "hints_given": [],
        "revealed_review": False,
    }
    update: Dict[str, Any] = {
        "student_id": student_id,
        "challenge_id": challenge_id,
        "files": files,
        "updated_at": utc_now(),
        "hint_level": hint_level if hint_level is not None else existing.get("hint_level", 0),
        "hints_given": existing.get("hints_given", []),
        "revealed_review": (
            revealed_review if revealed_review is not None else existing.get("revealed_review", False)
        ),
    }
    await db["debug_workspaces"].update_one(
        {"student_id": student_id, "challenge_id": challenge_id},
        {"$set": update},
        upsert=True,
    )
    return update


async def reset_workspace(db: Any, student_id: str, challenge_id: str, starter_files: Dict[str, str]) -> Dict[str, str]:
    existing = await get_workspace(db, student_id, challenge_id)
    if existing:
        await db["debug_workspaces"].update_one(
            {"student_id": student_id, "challenge_id": challenge_id},
            {"$set": {"files": dict(starter_files), "updated_at": utc_now()}},
        )
    return dict(starter_files)


def public_challenge_summary(ch: Dict[str, Any]) -> Dict[str, Any]:
    """Strip hidden_tests, solution_files, introduced_bugs, and mongo_eval.reference_query before returning to client."""
    return {
        "id": ch["id"],
        "title": ch["title"],
        "scenario": ch.get("scenario") or ch["problem_description"],
        "technology": ch["technology"],
        "topic": ch.get("topic") or ch["learning_concept"],
        "lab_category": ch.get("lab_category", "backend"),
        "difficulty": ch["difficulty"],
        "version": ch.get("version", "1.0.0"),
        "learning_concept": ch["learning_concept"],
        "mistake_category": ch["mistake_category"],
        "xp": ch.get("xp", 50),
        "problem_description": ch["problem_description"],
        "requirements": ch.get("requirements", []),
        "expected_behaviour": ch.get("expected_behaviour", ""),
        "evaluation_criteria": ch.get("evaluation_criteria", []),
        "related_concepts": ch.get("related_concepts", []),
        "source": ch.get("source", "curated"),
        "file_count": len(ch.get("starter_files", {})),
        "bug_count": len(ch.get("introduced_bugs") or []),
    }
