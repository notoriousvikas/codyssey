"""Modular RAG (Retrieval-Augmented Generation) Knowledge Base & Retrieval Service.

Stores and retrieves structured knowledge documents in MongoDB (`debug_knowledge_base`):
- Programming concepts & API development practices
- Language & framework documentation (Node.js/Express, Python/FastAPI)
- MongoDB query, aggregation, update, and indexing patterns
- Common programming mistakes & debugging patterns
- Existing DevLabs lesson markdown docs (auto-indexed from `app/devlabs/content`)
- Previously validated debugging challenges (indexed as reusable templates)

Uses deterministic TF-IDF / BM25-style scoring + strict technology/concept metadata
filtering so retrieval is fast, explainable, and works both with real MongoDB and
in-memory test databases without requiring external vector DB infrastructure.
"""
from __future__ import annotations

import math
import re
from collections import Counter
from pathlib import Path
from typing import Any, Dict, List, Optional

from app.debugging import store

_TOKEN_RE = re.compile(r"[a-z0-9_$]+")
_STOPWORDS = {
    "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
    "have", "has", "not", "but", "you", "your", "can", "use", "using", "when",
    "into", "must", "should", "will", "how", "why", "what", "which", "all",
}


def _tokenize(text: str) -> List[str]:
    tokens = _TOKEN_RE.findall((text or "").lower())
    return [t for t in tokens if len(t) > 1 and t not in _STOPWORDS]


CURATED_KNOWLEDGE_DOCS: List[Dict[str, Any]] = [
    {
        "id": "kb-node-async-await",
        "title": "Node.js & Express Async/Await Debugging Patterns",
        "doc_type": "debugging_pattern",
        "technology": "node-express",
        "topic": "async_await",
        "concepts": ["async_await", "response_handling"],
        "content": (
            "In Express route handlers calling async repositories or DB queries, omitting `await` returns "
            "a pending Promise object which JSON.stringify serializes as `{}`. Always mark the handler `async` "
            "and `await` every async call before checking falsy values (`if (!item)`) or sending `res.json()`. "
            "Common mistake: `if (!promise)` is always false because a Promise object is truthy."
        ),
    },
    {
        "id": "kb-node-early-return-headers",
        "title": "Express Response Lifecycle & Early Return Pattern",
        "doc_type": "common_mistake",
        "technology": "node-express",
        "topic": "rest_apis",
        "concepts": ["response_handling", "routing_and_status_codes"],
        "content": (
            "Calling `res.status(404).json(...)` does NOT exit the JavaScript function. Without `return`, "
            "execution falls through to a subsequent `res.json(...)` and throws `ERR_HTTP_HEADERS_SENT` "
            "(Cannot set headers after they are sent). Always write `return res.status(404).json(...)` "
            "in guard clauses. Use 201 for POST resource creation, 204 for empty DELETE, 400 for validation, "
            "401 for missing/invalid auth, 403 for insufficient role, 404 for missing resource, 409 for conflict."
        ),
    },
    {
        "id": "kb-node-middleware-errors",
        "title": "Express Middleware Chain & 4-Arg Error Handling",
        "doc_type": "framework_doc",
        "technology": "node-express",
        "topic": "middleware",
        "concepts": ["middleware_error_handling", "request_params_and_body"],
        "content": (
            "Express distinguishes error-handling middleware strictly by arity: `(err, req, res, next)` "
            "must declare all 4 parameters. Register `app.use(express.json())` before routes so `req.body` "
            "is populated. Read URL path segments from `req.params`, query strings from `req.query`, and "
            "JSON payloads from `req.body`. Forward async errors via `next(err)` or catch blocks."
        ),
    },
    {
        "id": "kb-node-auth-concurrency",
        "title": "Express Auth Guards & Concurrency / Race Conditions",
        "doc_type": "debugging_pattern",
        "technology": "node-express",
        "topic": "concurrency",
        "concepts": ["authentication_and_authorization", "concurrency_and_race_conditions"],
        "content": (
            "Authentication checks verify identity (401 Unauthorized when token is missing or invalid). "
            "Authorization checks verify permissions/roles/ownership (403 Forbidden when authenticated user "
            "lacks privileges). For inventory or balance updates, avoid check-then-act across an `await` "
            "boundary: two concurrent requests can both read `stock >= qty` before either decrements, causing "
            "negative stock. Reserve stock atomically before awaiting or serialize per-resource operations."
        ),
    },
    {
        "id": "kb-fastapi-rest-status",
        "title": "FastAPI Routing, HTTPException & Status Codes",
        "doc_type": "framework_doc",
        "technology": "python-fastapi",
        "topic": "rest_apis",
        "concepts": ["routing_and_status_codes", "error_handling"],
        "content": (
            "FastAPI routes return HTTP 200 by default even if you return `{'error': 'Not found'}`. "
            "To return 404/400/401/403/409, raise `HTTPException(status_code=404, detail='...')`. "
            "For resource creation, set `@app.post('/items', status_code=201)`. "
            "Route order matters: static routes like `/items/featured` must be declared before `/items/{item_id}`."
        ),
    },
    {
        "id": "kb-fastapi-pydantic-di",
        "title": "FastAPI Pydantic v2 Validation & Depends() Injection",
        "doc_type": "framework_doc",
        "technology": "python-fastapi",
        "topic": "dependency_injection",
        "concepts": ["pydantic_validation", "dependency_injection", "authentication_and_authorization"],
        "content": (
            "Use Pydantic `BaseModel` with `Field(..., gt=0, min_length=1)` to enforce positive quantities, "
            "non-empty strings, and valid ranges automatically (returning 422 Unprocessable Entity on violation). "
            "Reusable auth/header dependencies must be injected via `Depends(verify_api_key)` in the route "
            "signature — calling or passing the function without `Depends(...)` treats it as a query parameter."
        ),
    },
    {
        "id": "kb-fastapi-async-pagination",
        "title": "FastAPI Async Coroutines & Pagination Edge Cases",
        "doc_type": "debugging_pattern",
        "technology": "python-fastapi",
        "topic": "async_await",
        "concepts": ["async_functions", "pagination_and_edge_cases"],
        "content": (
            "Calling an `async def` helper without `await` returns a coroutine object, raising "
            "`TypeError: 'coroutine' object is not subscriptable` or RuntimeWarning 'coroutine was never awaited'. "
            "For 1-based pagination (`page >= 1`, `limit >= 1`), compute `offset = (page - 1) * limit` and slice "
            "`items[offset : offset + limit]`. Validate `page >= 1` and `limit` bounds to prevent negative slicing."
        ),
    },
    {
        "id": "kb-mongo-filters-sort",
        "title": "MongoDB Query Filters, Comparison Operators & Sorting",
        "doc_type": "mongodb_pattern",
        "technology": "mongodb",
        "topic": "query_filters",
        "concepts": ["query_filters", "projection_and_sorting"],
        "content": (
            "MongoDB filter operators: `$gt` (strictly greater), `$gte` (greater or equal), `$lt`, `$lte`, "
            "`$ne`, `$in`, `$nin`, `$and`, `$or`. Common bugs: using `$gt` instead of `$gte`, forgetting a "
            "nested condition like `stock: { $gt: 0 }`, inverting sort direction (`1` ascending vs `-1` descending), "
            "or mixing inclusion (`name: 1`) and exclusion (`price: 0`) in projection (only `_id: 0` can be mixed)."
        ),
    },
    {
        "id": "kb-mongo-aggregation",
        "title": "MongoDB Aggregation Pipeline Patterns & Pitfalls",
        "doc_type": "mongodb_pattern",
        "technology": "mongodb",
        "topic": "database_aggregation",
        "concepts": ["aggregation_pipelines"],
        "content": (
            "Place `$match` early in the pipeline before `$group` to filter documents accurately and reduce work. "
            "Inside `$group`, `$project`, and accumulator expressions, prefix document field names with `$` "
            "(e.g., `_id: '$status'`, `revenue: { $sum: '$total' }`). Omitting `$` treats the value as a literal "
            "string, causing `$sum: 'total'` to evaluate to 0. Sort aggregated outputs using the computed field names."
        ),
    },
    {
        "id": "kb-mongo-updates-indexes",
        "title": "MongoDB Update Operators & ESR Compound Indexing",
        "doc_type": "mongodb_pattern",
        "technology": "mongodb",
        "topic": "indexing",
        "concepts": ["update_operations", "indexing_and_optimization"],
        "content": (
            "MongoDB updates require atomic operators like `$set`, `$inc`, `$mul`, `$push`, `$pull`. "
            "Passing a plain document without `$set` fails or replaces the document. Use `updateMany` when "
            "modifying multiple matching records instead of `updateOne`. For compound indexes, follow the "
            "ESR rule (Equality, Sort, Range): equality fields first, then sort fields with matching direction, "
            "then range predicates."
        ),
    },
    {
        "id": "kb-api-best-practices",
        "title": "Production REST API Debugging Checklist",
        "doc_type": "api_practice",
        "technology": "all",
        "topic": "rest_apis",
        "concepts": ["rest_crud_logic", "routing_and_status_codes", "error_handling"],
        "content": (
            "Verify: (1) HTTP verbs & status codes match REST semantics (200/201/204/400/401/403/404/409/422), "
            "(2) input validation rejects empty/negative/wrong-type fields cleanly, (3) async calls are awaited "
            "and errors propagate to centralized handlers, (4) edge cases like empty collections, missing IDs, "
            "and boundary pagination values behave deterministically."
        ),
    },
]


def _load_devlabs_lesson_docs() -> List[Dict[str, Any]]:
    """Index existing DevLabs markdown lessons into the RAG knowledge base."""
    base = Path(__file__).resolve().parent.parent / "devlabs" / "content"
    if not base.exists():
        return []

    docs: List[Dict[str, Any]] = []
    tech_map = {
        "node-express": "node-express",
        "python-fastapi": "python-fastapi",
    }
    for folder, tech_id in tech_map.items():
        lessons_dir = base / folder / "lessons"
        if not lessons_dir.exists():
            continue
        for md_file in sorted(lessons_dir.glob("*.md")):
            try:
                raw = md_file.read_text(encoding="utf-8").strip()
            except OSError:
                continue
            if not raw:
                continue
            slug = md_file.stem
            # Extract first heading as title
            first_line = raw.splitlines()[0].lstrip("# ").strip()
            docs.append(
                {
                    "id": f"kb-lesson-{tech_id}-{slug}",
                    "title": first_line or slug.replace("-", " ").title(),
                    "doc_type": "lesson_doc",
                    "technology": tech_id,
                    "topic": slug.replace("-", "_"),
                    "concepts": [slug.replace("-", "_")],
                    "content": raw[:1400],
                }
            )
    return docs


async def seed_knowledge_base(db: Any) -> int:
    """Idempotently seed curated docs, DevLabs lessons, and verified challenges into RAG KB."""
    inserted = 0
    all_docs = list(CURATED_KNOWLEDGE_DOCS) + _load_devlabs_lesson_docs()
    for doc in all_docs:
        existing = await db["debug_knowledge_base"].find_one({"id": doc["id"]})
        if not existing:
            await db["debug_knowledge_base"].insert_one(
                {
                    **doc,
                    "tokens": _tokenize(f"{doc['title']} {doc.get('topic', '')} {' '.join(doc.get('concepts', []))} {doc['content']}"),
                    "updated_at": store.utc_now(),
                }
            )
            inserted += 1

    # Also index already-verified challenges as template examples
    verified_challenges = await store.list_challenges(db)
    for ch in verified_challenges:
        did = await index_validated_challenge(db, ch)
        if did:
            inserted += 1
    return inserted


async def index_validated_challenge(db: Any, challenge: Dict[str, Any]) -> bool:
    """Index a validated debugging challenge into `debug_knowledge_base` as a verified example."""
    doc_id = f"kb-challenge-{challenge['id']}"
    existing = await db["debug_knowledge_base"].find_one({"id": doc_id})
    if existing:
        return False
    bugs_desc = "; ".join(
        f"{b.get('title', '')} ({b.get('category', '')})"
        for b in (challenge.get("introduced_bugs") or [])
    )
    content = (
        f"Verified Challenge Template: {challenge['title']} ({challenge['difficulty']}). "
        f"Scenario: {challenge.get('scenario') or challenge.get('problem_description', '')[:300]}. "
        f"Expected behaviour: {challenge.get('expected_behaviour', '')[:250]}. "
        f"Bug patterns: {bugs_desc or challenge.get('mistake_category', '')}."
    )
    doc = {
        "id": doc_id,
        "title": f"Template: {challenge['title']}",
        "doc_type": "validated_challenge_example",
        "technology": challenge["technology"],
        "topic": challenge.get("topic") or challenge.get("learning_concept", ""),
        "concepts": [challenge.get("learning_concept", ""), challenge.get("mistake_category", "")],
        "content": content,
        "tokens": _tokenize(f"{challenge['title']} {challenge.get('learning_concept', '')} {content}"),
        "updated_at": store.utc_now(),
    }
    await db["debug_knowledge_base"].insert_one(doc)
    return True


async def retrieve_context(
    db: Any,
    *,
    technology: str,
    topic: Optional[str] = None,
    concepts: Optional[List[str]] = None,
    mistake_categories: Optional[List[str]] = None,
    query_text: str = "",
    top_k: int = 5,
) -> List[Dict[str, Any]]:
    """Retrieve the most relevant knowledge chunks for a technology, topic, and student weaknesses."""
    # Ensure KB is populated if empty
    count = await db["debug_knowledge_base"].count_documents({})
    if count == 0:
        await seed_knowledge_base(db)

    docs = await db["debug_knowledge_base"].find(
        {"technology": {"$in": [technology, "all"]}}
    ).to_list(length=300)
    if not docs:
        return []

    query_parts = [
        technology.replace("-", " "),
        (topic or "").replace("_", " "),
        " ".join(c.replace("_", " ") for c in (concepts or [])),
        " ".join(m.replace("_", " ") for m in (mistake_categories or [])),
        query_text,
    ]
    q_tokens = _tokenize(" ".join(query_parts))
    q_counts = Counter(q_tokens)

    # Compute document frequency for IDF weighting
    n_docs = len(docs)
    df: Counter[str] = Counter()
    for d in docs:
        toks = set(d.get("tokens") or _tokenize(f"{d.get('title', '')} {d.get('content', '')}"))
        for t in toks:
            df[t] += 1

    target_concepts = set(concepts or [])
    scored: List[Dict[str, Any]] = []
    for d in docs:
        d_tokens = d.get("tokens") or _tokenize(f"{d.get('title', '')} {d.get('content', '')}")
        d_counts = Counter(d_tokens)
        doc_len = max(1, len(d_tokens))

        score = 0.0
        for tok, qf in q_counts.items():
            tf = d_counts.get(tok, 0)
            if tf > 0:
                idf = math.log(1.0 + (n_docs - df[tok] + 0.5) / (df[tok] + 0.5))
                # BM25-style TF saturation
                bm25_tf = (tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * (doc_len / 120.0)))
                score += idf * bm25_tf * min(qf, 3)

        # Metadata boosts
        if d.get("technology") == technology:
            score += 1.2
        if topic and d.get("topic") == topic:
            score += 2.0
        doc_concepts = set(d.get("concepts") or [])
        overlap = len(target_concepts & doc_concepts)
        if overlap:
            score += 2.5 * overlap
        if d.get("doc_type") in ("debugging_pattern", "mongodb_pattern", "common_mistake"):
            score += 0.6

        if score > 0:
            scored.append(
                {
                    "id": d["id"],
                    "title": d["title"],
                    "doc_type": d.get("doc_type", "concept"),
                    "technology": d.get("technology", technology),
                    "topic": d.get("topic", ""),
                    "concepts": d.get("concepts", []),
                    "score": round(score, 3),
                    "content": d["content"],
                }
            )

    scored.sort(key=lambda x: x["score"], reverse=True)
    return scored[:top_k]


def format_rag_prompt_block(chunks: List[Dict[str, Any]], max_chars: int = 2400) -> str:
    """Format retrieved knowledge chunks into a compact, grounded prompt section."""
    if not chunks:
        return "No additional reference chunks retrieved."
    lines: List[str] = []
    used = 0
    for idx, ch in enumerate(chunks, start=1):
        entry = f"[{idx}] ({ch['doc_type']}) {ch['title']}:\n{ch['content']}"
        if used + len(entry) > max_chars:
            remaining = max_chars - used
            if remaining > 120:
                lines.append(entry[:remaining] + "...")
            break
        lines.append(entry)
        used += len(entry) + 2
    return "\n\n".join(lines)
