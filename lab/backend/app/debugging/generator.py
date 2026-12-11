"""RAG-Powered Adaptive Debugging Challenge Generator with Strict Validation Gate.

Workflow for every new adaptive challenge:
1. Identify selected technology & optional topic.
2. Retrieve relevant concepts, docs, and debugging patterns via `rag_service`.
3. Retrieve ONLY relevant student mistake memory via `profile_service`.
4. Determine appropriate difficulty via `difficulty_service`.
5. Ask Groq to generate a realistic, genuinely NEW buggy project (with scenario,
   introduced_bugs, hidden_tests, bug_explanations, progressive_hints).
6. Generate/validate the reference solution independently via `validation_service`
   (structure check + supported dependencies + starter MUST fail + solution MUST pass).
7. Retry/regenerate once with validation feedback if the first candidate fails.
8. Persist validated challenge with version & evaluation_metadata and index it in RAG KB.
"""
from __future__ import annotations

import uuid
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field, ValidationError

from app.debugging import (
    difficulty_service,
    evaluator,
    groq_client,
    profile_service,
    rag_service,
    store,
    validation_service,
)
from app.debugging.taxonomy import (
    TECHNOLOGIES,
    normalize_category,
)


class _IntroducedBugSpec(BaseModel):
    id: str = Field(default="bug_1", max_length=60)
    title: str = Field(..., min_length=4, max_length=140)
    category: str = Field(default="logic_or_edge_case", max_length=80)
    concept: str = Field(default="general", max_length=80)
    severity: str = Field(default="medium", max_length=20)
    file: str = Field(default="", max_length=120)
    description: str = Field(default="", max_length=400)
    fix_patterns: List[str] = Field(default_factory=list)
    test_keywords: List[str] = Field(default_factory=list)


class _GeneratedCodeChallenge(BaseModel):
    title: str = Field(..., min_length=5, max_length=120)
    scenario: str = Field(default="", max_length=800)
    problem_description: str = Field(..., min_length=30, max_length=1500)
    topic: str = Field(default="", max_length=80)
    requirements: List[str] = Field(..., min_length=2, max_length=6)
    expected_behaviour: str = Field(..., min_length=15, max_length=600)
    learning_concept: str = Field(..., min_length=2, max_length=80)
    mistake_category: str = Field(..., min_length=2, max_length=80)
    evaluation_criteria: List[str] = Field(..., min_length=2, max_length=5)
    related_concepts: List[str] = Field(..., min_length=2, max_length=6)
    introduced_bugs: List[_IntroducedBugSpec] = Field(default_factory=list)
    bug_explanations: List[str] = Field(default_factory=list)
    starter_files: Dict[str, str] = Field(..., min_length=1)
    solution_files: Dict[str, str] = Field(default_factory=dict)
    hidden_tests: Dict[str, str] = Field(default_factory=dict)
    progressive_hints: List[str] = Field(..., min_length=4, max_length=4)
    # Optional MongoDB-specific eval fields
    mongo_eval_kind: Optional[str] = None
    mongo_collection: Optional[str] = None
    mongo_ordered: bool = False
    mongo_reference_query: Optional[str] = None


def _technology_prompt_spec(technology: str) -> str:
    if technology == "node-express":
        return (
            "Technology: Node.js + Express (CommonJS, Express 5 available, NO external DB).\n"
            "- Entry file MUST be `server.js` listening on `process.env.PORT || 3000`.\n"
            "- `starter_files` and `solution_files` must be valid JS files (e.g. `server.js` and optional helper file).\n"
            "- `hidden_tests` MUST have ONE file like `challenge.test.js` using this EXACT harness format:\n"
            "  `module.exports = ({ test, api, assert }) => { test('...', async () => { const r = await api.get('/...'); assert.strictEqual(r.status, 200); }); };`\n"
            "- `api` has `.get(path, opts)`, `.post(path, body, opts)`, `.put(...)`, `.patch(...)`, `.delete(...)`; `r.status` is HTTP status, `r.body` is parsed JSON.\n"
            "- NEVER use Python or external npm packages other than `express`, `jsonwebtoken`, `bcrypt`."
        )
    if technology == "python-fastapi":
        return (
            "Technology: Python + FastAPI (FastAPI + Pydantic v2 + pytest + TestClient available, NO external DB).\n"
            "- Entry file MUST be `app/main.py` exposing `app = FastAPI()`.\n"
            "- `starter_files` and `solution_files` must contain `app/main.py`.\n"
            "- `hidden_tests` MUST have ONE file like `test_challenge.py` starting with:\n"
            "  `from fastapi.testclient import TestClient\\nfrom app.main import app\\nclient = TestClient(app)`\n"
            "  followed by 3-4 `def test_...():` functions using plain `assert`.\n"
            "- NEVER use JavaScript or external packages outside stdlib + fastapi/pydantic/starlette/httpx/pytest/jwt."
        )
    return (
        "Technology: MongoDB Practice Database (mongosh syntax executed by safe parser).\n"
        "- Available collections in the seeded practice DB: `users`, `products`, `orders`, `courses`.\n"
        "  * `products` fields: name, category, price, stock, rating, tags\n"
        "  * `orders` fields: userId, status ('paid'|'shipped'|'pending'|'cancelled'), total, items, createdAt\n"
        "  * `users` fields: name, email, role, active, city, age\n"
        "  * `courses` fields: title, level, tags, durationHours, price, enrolled\n"
        "- `starter_files` MUST contain `query.mongodb.js` with ONE buggy `db.<collection>.<method>(...)` statement.\n"
        "- `solution_files` MUST contain `query.mongodb.js` with the fixed `db.<collection>.<method>(...)` statement.\n"
        "- `hidden_tests` MUST be `{}`.\n"
        "- Set `mongo_eval_kind` to `'read'`, `'write'`, or `'index'`, `mongo_collection` to the collection name, "
        "`mongo_ordered` (bool), and `mongo_reference_query` to the exact fixed query string."
    )


async def _generate_reference_solution_separately(
    technology: str,
    parsed: _GeneratedCodeChallenge,
    validation_feedback: str = "",
) -> Optional[Dict[str, str]]:
    """Generate (or repair) the reference solution in a dedicated Groq call."""
    if not groq_client.is_configured():
        return None

    system_prompt = (
        "You are a senior engineer fixing a buggy debugging-lab project so it passes 100% of its tests.\n"
        "Return STRICT JSON: {\"solution_files\": {\"<path>\": \"<fixed code>\"}}."
    )
    user_prompt = (
        f"Technology: {technology}\n"
        f"Title: {parsed.title}\n"
        f"Requirements:\n" + "\n".join(f"- {r}" for r in parsed.requirements) + "\n\n"
        f"Buggy starter files:\n{parsed.starter_files}\n\n"
        f"Hidden tests that MUST pass:\n{parsed.hidden_tests}\n"
        + (f"\nPrevious validation failure to fix:\n{validation_feedback}\n" if validation_feedback else "")
    )
    res = await groq_client.chat_json(
        [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.2,
        max_tokens=2200,
        timeout=30.0,
    )
    if res and isinstance(res.get("solution_files"), dict) and res["solution_files"]:
        return {str(k): str(v) for k, v in res["solution_files"].items()}
    return None


async def _verify_candidate(candidate: Dict[str, Any], verifier_user_id: str) -> bool:
    """Backward-compatible boolean wrapper around `validation_service.validate_challenge_candidate`."""
    report = await validation_service.validate_challenge_candidate(candidate, verifier_user_id)
    return bool(report["valid"])


async def generate_adaptive_challenge(
    db: Any,
    student_id: str,
    technology: str,
    *,
    topic: Optional[str] = None,
    difficulty: Optional[str] = None,
    focus_concept: Optional[str] = None,
    force_new: bool = False,
) -> Dict[str, Any]:
    """RAG-powered adaptive challenge selection/generation with strict validation gate."""
    if technology not in TECHNOLOGIES:
        raise evaluator.DebuggingValidationError(f"Unsupported technology: {technology}")

    tech_meta = TECHNOLOGIES[technology]
    memory = await profile_service.get_relevant_student_memory(db, student_id, technology)
    solved_ids = set(memory.get("solved_challenge_ids") or [])
    profile = await profile_service.get_profile(db, student_id)
    target_difficulty = difficulty_service.resolve_target_difficulty(
        profile, technology, requested_difficulty=difficulty
    )

    repeated_mistakes = memory.get("repeated_mistakes") or []
    weak_concepts = memory.get("weak_concepts") or []
    improved_concepts = memory.get("improved_concepts") or []

    target_concept = (
        focus_concept
        or topic
        or (weak_concepts[0]["concept"] if weak_concepts else tech_meta["concepts"][0])
    )
    target_topic = topic or target_concept
    target_mistake = (
        repeated_mistakes[0]["category"] if repeated_mistakes else "logic_or_edge_case"
    )

    # Step 2 (RAG): Retrieve ONLY relevant knowledge chunks for this tech, topic & weaknesses
    rag_chunks = await rag_service.retrieve_context(
        db,
        technology=technology,
        topic=target_topic,
        concepts=[target_concept] + [c["concept"] for c in weak_concepts[:2]],
        mistake_categories=[m["category"] for m in repeated_mistakes[:2]],
        query_text=f"{target_difficulty} debugging {target_topic}",
        top_k=5,
    )
    rag_sources = [
        {"id": c["id"], "title": c["title"], "doc_type": c["doc_type"], "score": c["score"]}
        for c in rag_chunks
    ]

    existing_challenges = await store.list_challenges(db, technology=technology)
    existing_titles = [c["title"] for c in existing_challenges]

    # 1. Reuse an existing verified unsolved challenge if not forcing fresh generation
    if not force_new:
        matching_pool = [
            c
            for c in existing_challenges
            if c["id"] not in solved_ids
            and c.get("difficulty") == target_difficulty
            and (
                c.get("learning_concept") == target_concept
                or c.get("topic") == target_topic
                or c.get("mistake_category") == target_mistake
            )
        ]
        if matching_pool:
            chosen = matching_pool[0]
            return {
                "challenge": store.public_challenge_summary(chosen),
                "generated": False,
                "verified": True,
                "rag_sources": rag_sources,
                "reason": (
                    f"Selected verified challenge targeting `{target_concept}` "
                    f"at `{target_difficulty}` level using RAG context."
                ),
            }

    # 2. Generate a brand-new scenario with Groq (grounded in RAG + relevant student memory)
    if groq_client.is_configured():
        xp_map = {"beginner": 55, "intermediate": 85, "advanced": 120}
        rag_block = rag_service.format_rag_prompt_block(rag_chunks)
        weak_summary = (
            ", ".join(
                f"{c['concept']} ({c['mistake_count']} mistakes, {c['successful_fixes']} fixes)"
                for c in weak_concepts[:3]
            )
            or "None recorded yet"
        )
        improved_summary = (
            ", ".join(c["concept"] for c in improved_concepts[:3]) or "None yet"
        )
        mistake_summary = (
            ", ".join(f"{m['category']} ({m['count']}x)" for m in repeated_mistakes[:3])
            or "None yet"
        )

        system_prompt = (
            "You are a senior software engineering curriculum author creating a REALISTIC debugging lab challenge.\n"
            "Requirements:\n"
            "- Design a genuinely NEW real-world engineering scenario (do NOT repeat existing titles/scenarios).\n"
            "- Include 2-3 realistic logical/API/async/validation/database bugs (NOT trivial typos or missing lines).\n"
            "- `starter_files` must be realistic runnable buggy code that FAILS the hidden tests.\n"
            "- `solution_files` must be clean working code that PASSES 100% of the hidden tests.\n"
            "- `introduced_bugs` must list each intentional bug with id, title, category, concept, severity, file, description, fix_patterns (regex strings), test_keywords.\n"
            "- `bug_explanations` must explain each bug clearly for post-solve review.\n"
            "- `progressive_hints` MUST contain EXACTLY 4 strings: [L1 conceptual direction, L2 relevant function/concept, L3 underlying mistake, L4 small 1-3 line syntax clue].\n"
            "- Output STRICT JSON matching the requested schema."
        )
        user_prompt = (
            f"{_technology_prompt_spec(technology)}\n\n"
            f"=== RAG KNOWLEDGE CONTEXT ===\n{rag_block}\n\n"
            f"=== STUDENT ADAPTIVE PROFILE (Relevant Weaknesses Only) ===\n"
            f"- Target Difficulty: {target_difficulty}\n"
            f"- Selected Topic: {target_topic}\n"
            f"- Target Weak Concept: {target_concept}\n"
            f"- Recurring Mistakes: {mistake_summary}\n"
            f"- Weak Concepts: {weak_summary}\n"
            f"- Recently Improved Concepts (advance beyond basics here): {improved_summary}\n"
            f"- Existing challenge titles to AVOID repeating: {', '.join(existing_titles[:15])}\n\n"
            "Return a single JSON object with keys:\n"
            "title, scenario, problem_description, topic, requirements (array of strings), expected_behaviour, "
            "learning_concept, mistake_category, evaluation_criteria (array of strings), "
            "related_concepts (array of strings), introduced_bugs (array of objects), "
            "bug_explanations (array of strings), starter_files (object path->code), "
            "solution_files (object path->code), hidden_tests (object path->code), "
            "progressive_hints (array of exactly 4 strings), "
            "mongo_eval_kind (null or 'read'|'write'|'index'), mongo_collection (null or string), "
            "mongo_ordered (boolean), mongo_reference_query (null or string)."
        )

        raw = await groq_client.chat_json(
            [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.55,
            max_tokens=3400,
            timeout=35.0,
        )

        if raw:
            try:
                parsed = _GeneratedCodeChallenge.model_validate(raw)
                starter_clean = evaluator.clean_files(parsed.starter_files)

                # Generate reference solution separately if omitted
                sol_files_raw = parsed.solution_files
                if not sol_files_raw:
                    sol_files_raw = (
                        await _generate_reference_solution_separately(technology, parsed)
                        or {}
                    )

                if sol_files_raw:
                    solution_clean = evaluator.clean_files(sol_files_raw)
                    introduced_bugs = [
                        {
                            "id": b.id,
                            "title": b.title,
                            "category": normalize_category(b.category, target_mistake),
                            "concept": b.concept or parsed.learning_concept,
                            "severity": b.severity if b.severity in ("low", "medium", "high") else "medium",
                            "file": b.file,
                            "description": b.description,
                            "fix_patterns": b.fix_patterns,
                            "test_keywords": b.test_keywords,
                        }
                        for b in parsed.introduced_bugs
                    ]

                    candidate: Dict[str, Any] = {
                        "id": f"dbg-ai-{technology.split('-')[0]}-{uuid.uuid4().hex[:8]}",
                        "title": parsed.title,
                        "scenario": parsed.scenario or parsed.problem_description,
                        "technology": technology,
                        "topic": parsed.topic or target_topic,
                        "lab_category": tech_meta["lab_category"],
                        "difficulty": target_difficulty,
                        "version": "1.0.0",
                        "learning_concept": parsed.learning_concept,
                        "mistake_category": normalize_category(parsed.mistake_category, target_mistake),
                        "xp": xp_map.get(target_difficulty, 60),
                        "problem_description": parsed.problem_description,
                        "requirements": parsed.requirements,
                        "expected_behaviour": parsed.expected_behaviour,
                        "evaluation_criteria": parsed.evaluation_criteria,
                        "related_concepts": parsed.related_concepts,
                        "introduced_bugs": introduced_bugs,
                        "bug_explanations": parsed.bug_explanations,
                        "entry": tech_meta["entry"],
                        "needs_mongo": technology == "mongodb",
                        "starter_files": starter_clean,
                        "solution_files": solution_clean,
                        "hidden_tests": parsed.hidden_tests if technology != "mongodb" else {},
                        "progressive_hints": parsed.progressive_hints,
                        "rag_context_ids": [c["id"] for c in rag_chunks],
                    }
                    if technology == "mongodb":
                        ref_q = parsed.mongo_reference_query or next(iter(solution_clean.values()))
                        candidate["mongo_eval"] = {
                            "kind": parsed.mongo_eval_kind or "read",
                            "collection": parsed.mongo_collection or "products",
                            "ordered": bool(parsed.mongo_ordered),
                            "ignore_ids": False,
                            "reference_query": ref_q,
                        }

                    # Run strict validation pipeline
                    report = await validation_service.validate_challenge_candidate(candidate)

                    # If reference solution failed tests, try 1 targeted separate regeneration
                    if not report["valid"] and report.get("stage") == "solution_execution":
                        repaired = await _generate_reference_solution_separately(
                            technology,
                            parsed,
                            validation_feedback="; ".join(report.get("reasons") or []),
                        )
                        if repaired:
                            candidate["solution_files"] = evaluator.clean_files(repaired)
                            if technology == "mongodb":
                                candidate["mongo_eval"]["reference_query"] = next(
                                    iter(candidate["solution_files"].values())
                                )
                            report = await validation_service.validate_challenge_candidate(candidate)

                    if report["valid"]:
                        candidate["evaluation_metadata"] = report["evaluation_metadata"]
                        saved = await store.save_generated_challenge(db, candidate)
                        await rag_service.index_validated_challenge(db, saved)
                        return {
                            "challenge": store.public_challenge_summary(saved),
                            "generated": True,
                            "verified": True,
                            "rag_sources": rag_sources,
                            "validation": report["evaluation_metadata"],
                            "reason": (
                                f"Generated and verified a new {target_difficulty} {tech_meta['label']} "
                                f"challenge targeting `{candidate['learning_concept']}` using "
                                f"{len(rag_sources)} RAG knowledge chunk(s)."
                            ),
                        }
            except (ValidationError, evaluator.DebuggingValidationError):
                pass

    # 3. Safe fallback: return best verified challenge for this technology (never publish unverified AI output)
    fallback_pool = [c for c in existing_challenges if c["id"] not in solved_ids] or existing_challenges
    if not fallback_pool:
        raise evaluator.DebuggingValidationError(
            f"No verified debugging challenges available for {technology}.", status_code=404
        )
    fallback_pool.sort(
        key=lambda c: (
            c.get("difficulty") == target_difficulty,
            c.get("topic") == target_topic,
            c.get("learning_concept") == target_concept,
        ),
        reverse=True,
    )
    chosen = fallback_pool[0]
    return {
        "challenge": store.public_challenge_summary(chosen),
        "generated": False,
        "verified": True,
        "rag_sources": rag_sources,
        "reason": (
            "Selected the best verified challenge matching your profile "
            "(newly generated candidate did not pass automated verification or AI was unavailable)."
        ),
    }
