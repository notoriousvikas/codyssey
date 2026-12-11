from datetime import datetime, timezone
import math
from typing import Any, Dict, List, Optional
import uuid
from app.core.exceptions import NotFoundException
from app.schemas.common import PaginatedResponse
from app.schemas.problem import (
    DiscussionCreate,
    DiscussionPost,
    ProblemDetail,
    ProblemListItem,
    TestCasePublic,
)


async def list_problems(
    db: Any,
    user_id: str,
    search: Optional[str] = None,
    difficulty: Optional[str] = None,
    language: Optional[str] = None,
    topic: Optional[str] = None,
    status: Optional[str] = None,
    bookmarked_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> PaginatedResponse[ProblemListItem]:
    filt: Dict[str, Any] = {}
    if difficulty:
        filt["difficulty"] = difficulty
    if language:
        filt["supported_languages"] = language
    if topic:
        filt["topics"] = topic
    if search:
        filt["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"topics": {"$regex": search, "$options": "i"}},
        ]

    all_docs = await db["coding_problems"].find(filt).sort("number", 1).to_list(length=500)

    progress = await db["user_progress"].find_one({"user_id": user_id}) or {}
    solved_ids = set(progress.get("solved_problem_ids", []))
    attempted_ids = set(progress.get("attempted_problem_ids", []))

    bookmark_docs = await db["bookmarks"].find({"user_id": user_id}).to_list(length=500)
    bookmarked_ids = {b["problem_id"] for b in bookmark_docs}

    items: List[ProblemListItem] = []
    for doc in all_docs:
        pid = doc["id"]
        if pid in solved_ids:
            prob_status = "solved"
        elif pid in attempted_ids:
            prob_status = "attempted"
        else:
            prob_status = "unsolved"

        is_bookmarked = pid in bookmarked_ids

        if status and prob_status != status:
            continue
        if bookmarked_only and not is_bookmarked:
            continue

        items.append(
            ProblemListItem(
                id=pid,
                number=doc["number"],
                slug=doc["slug"],
                title=doc["title"],
                difficulty=doc["difficulty"],
                topics=doc["topics"],
                supported_languages=doc["supported_languages"],
                acceptance_rate=doc.get("acceptance_rate", 62.5),
                xp_reward=doc.get("xp_reward", 50),
                is_daily_challenge=doc.get("is_daily_challenge", False),
                status=prob_status,
                bookmarked=is_bookmarked,
            )
        )

    total = len(items)
    total_pages = max(1, math.ceil(total / page_size))
    start = (page - 1) * page_size
    paged = items[start : start + page_size]

    return PaginatedResponse[ProblemListItem](
        items=paged,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


async def get_problem_detail(db: Any, slug_or_id: str, user_id: str) -> ProblemDetail:
    doc = await db["coding_problems"].find_one(
        {"$or": [{"slug": slug_or_id}, {"id": slug_or_id}]}
    )
    if not doc:
        raise NotFoundException("Problem", slug_or_id)

    pid = doc["id"]
    progress = await db["user_progress"].find_one({"user_id": user_id}) or {}
    solved_ids = set(progress.get("solved_problem_ids", []))
    attempted_ids = set(progress.get("attempted_problem_ids", []))
    prob_status = "solved" if pid in solved_ids else ("attempted" if pid in attempted_ids else "unsolved")

    bookmark = await db["bookmarks"].find_one({"user_id": user_id, "problem_id": pid})

    tc_docs = await db["test_cases"].find({"problem_id": pid, "is_sample": True}).to_list(length=50)
    sample_cases = [
        TestCasePublic(
            id=tc["id"],
            input=tc["input"],
            expected_output=tc["expected_output"],
            is_sample=True,
        )
        for tc in tc_docs
    ]

    discussions = [
        DiscussionPost(**d) for d in doc.get("discussions", [])
    ]

    return ProblemDetail(
        id=pid,
        number=doc["number"],
        slug=doc["slug"],
        title=doc["title"],
        difficulty=doc["difficulty"],
        topics=doc["topics"],
        supported_languages=doc["supported_languages"],
        acceptance_rate=doc.get("acceptance_rate", 62.5),
        xp_reward=doc.get("xp_reward", 50),
        is_daily_challenge=doc.get("is_daily_challenge", False),
        status=prob_status,
        bookmarked=bookmark is not None,
        statement=doc["statement"],
        examples=doc["examples"],
        constraints=doc["constraints"],
        hints=doc.get("hints", []),
        editorial=doc.get("editorial", ""),
        starter_code=doc["starter_code"],
        sample_test_cases=sample_cases,
        discussions=discussions,
    )


async def toggle_bookmark(db: Any, problem_id: str, user_id: str) -> bool:
    problem = await db["coding_problems"].find_one({"id": problem_id})
    if not problem:
        raise NotFoundException("Problem", problem_id)

    existing = await db["bookmarks"].find_one({"user_id": user_id, "problem_id": problem_id})
    if existing:
        await db["bookmarks"].delete_one({"user_id": user_id, "problem_id": problem_id})
        return False

    await db["bookmarks"].insert_one(
        {
            "id": f"bmk_{uuid.uuid4().hex[:10]}",
            "user_id": user_id,
            "problem_id": problem_id,
            "created_at": datetime.now(timezone.utc),
        }
    )
    return True


async def add_discussion(
    db: Any, problem_id: str, user: Dict[str, Any], payload: DiscussionCreate
) -> DiscussionPost:
    problem = await db["coding_problems"].find_one({"id": problem_id})
    if not problem:
        raise NotFoundException("Problem", problem_id)

    post = {
        "id": f"disc_{uuid.uuid4().hex[:10]}",
        "author": user["username"],
        "title": payload.title,
        "content": payload.content,
        "upvotes": 1,
        "created_at": datetime.now(timezone.utc),
    }
    discussions = problem.get("discussions", [])
    discussions.insert(0, post)
    await db["coding_problems"].update_one(
        {"id": problem_id}, {"$set": {"discussions": discussions}}
    )
    return DiscussionPost(**post)
