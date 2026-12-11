"""End-to-end tests for the AI-Powered Adaptive Debugging module."""
import os
import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

os.environ["USE_IN_MEMORY_DB"] = "true"

from app.core.config import settings
from app.db.database import db_manager
from app.debugging import catalog, generator, groq_client, rag_service, store, validation_service
from app.main import app
from app.seed import seed_dev_data
from app.seed_labs import seed_labs_data
from app.seed_projects import seed_projects_data


@pytest_asyncio.fixture
async def client():
    settings.USE_IN_MEMORY_DB = True
    await db_manager.connect()
    await seed_dev_data(db_manager.db)
    await seed_projects_data(db_manager.db)
    await seed_labs_data(db_manager.db)
    await store.seed_debugging_challenges(db_manager.db)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    await db_manager.disconnect()


@pytest.mark.asyncio
async def test_catalog_and_technology_isolation(client: AsyncClient):
    r_all = await client.get("/api/v1/debugging/challenges")
    assert r_all.status_code == 200
    items = r_all.json()["items"]
    assert len(items) == len(catalog.CURATED_CHALLENGES)

    # Technology isolation: Node.js filter must only return node-express challenges
    r_node = await client.get("/api/v1/debugging/challenges?technology=node-express")
    assert r_node.status_code == 200
    node_items = r_node.json()["items"]
    assert len(node_items) == 3
    assert all(c["technology"] == "node-express" for c in node_items)

    # Hidden tests and solution_files must NEVER leak in list or detail responses
    for item in items:
        assert "hidden_tests" not in item
        assert "solution_files" not in item
        assert "mongo_eval" not in item

    detail = await client.get("/api/v1/debugging/challenges/dbg-node-products-async")
    assert detail.status_code == 200
    d = detail.json()
    assert "hidden_tests" not in d
    assert "solution_files" not in d
    assert "server.js" in d["files"]
    assert "repo.js" in d["files"]


@pytest.mark.asyncio
async def test_workspace_save_reset_and_unchanged_guard(client: AsyncClient):
    cid = "dbg-node-products-async"
    detail = (await client.get(f"/api/v1/debugging/challenges/{cid}")).json()
    starter = detail["files"]

    # Submitting unchanged buggy starter must fail and award 0 XP
    unchanged_r = await client.post(
        f"/api/v1/debugging/challenges/{cid}/submit",
        json={"files": starter},
    )
    assert unchanged_r.status_code == 200
    body = unchanged_r.json()
    assert body["solved"] is False
    assert body["unchanged"] is True
    assert body["xp_awarded"] == 0

    # Save modified workspace and verify persistence
    modified = {**starter, "server.js": starter["server.js"] + "\n// editing"}
    save_r = await client.put(
        f"/api/v1/debugging/challenges/{cid}/workspace",
        json={"files": modified},
    )
    assert save_r.status_code == 200
    reloaded = (await client.get(f"/api/v1/debugging/challenges/{cid}")).json()
    assert "// editing" in reloaded["files"]["server.js"]

    # Reset restores starter
    reset_r = await client.post(f"/api/v1/debugging/challenges/{cid}/reset")
    assert reset_r.status_code == 200
    assert "// editing" not in reset_r.json()["files"]["server.js"]


@pytest.mark.asyncio
async def test_progressive_hints_and_review_gate(client: AsyncClient, monkeypatch):
    # Disable external Groq network call in this unit test to keep it fast & deterministic
    monkeypatch.setattr(groq_client, "is_configured", lambda: False)

    cid = "dbg-fastapi-inventory-status"
    detail = (await client.get(f"/api/v1/debugging/challenges/{cid}")).json()
    files = detail["files"]

    # Review must be blocked before solving or 3 attempts
    rev_blocked = await client.post(f"/api/v1/debugging/challenges/{cid}/review")
    assert rev_blocked.status_code == 403

    # Progressive hints advance 1 -> 2 -> 3 -> 4 (cannot jump directly to 4)
    h1 = await client.post(
        f"/api/v1/debugging/challenges/{cid}/hint",
        json={"files": files, "level": 4},
    )
    assert h1.status_code == 200
    assert h1.json()["level"] == 1
    assert h1.json()["level_name"] == "Direction"

    h2 = await client.post(f"/api/v1/debugging/challenges/{cid}/hint", json={"files": files})
    assert h2.status_code == 200
    assert h2.json()["level"] == 2
    assert h2.json()["level_name"] == "Narrow Down"

    h3 = await client.post(f"/api/v1/debugging/challenges/{cid}/hint", json={"files": files})
    assert h3.status_code == 200
    assert h3.json()["level"] == 3
    assert h3.json()["level_name"] == "Debugging Guidance"

    h4 = await client.post(f"/api/v1/debugging/challenges/{cid}/hint", json={"files": files})
    assert h4.status_code == 200
    assert h4.json()["level"] == 4
    assert h4.json()["level_name"] == "Small Code Clue"
    assert h4.json()["has_next_hint"] is False

    # Explain error works cleanly without leaking full solution
    exp = await client.post(
        f"/api/v1/debugging/challenges/{cid}/explain-error",
        json={"files": files, "error_output": "AssertionError: assert 200 == 404"},
    )
    assert exp.status_code == 200
    assert "explanation" in exp.json()
    assert len(exp.json()["related_concepts"]) > 0


@pytest.mark.asyncio
async def test_real_execution_mistake_tracking_and_intelligence(client: AsyncClient, monkeypatch):
    monkeypatch.setattr(groq_client, "is_configured", lambda: False)

    cid = "dbg-node-products-async"
    ch = await store.get_challenge(db_manager.db, cid)
    assert ch is not None

    # 1. Submit still-buggy modified code -> real runner fails -> mistake recorded
    still_buggy = {
        **ch["starter_files"],
        "server.js": ch["starter_files"]["server.js"].replace("Product API", "Product API v2"),
    }
    fail_r = await client.post(
        f"/api/v1/debugging/challenges/{cid}/submit",
        json={"files": still_buggy},
    )
    assert fail_r.status_code == 200
    fbody = fail_r.json()
    assert fbody["solved"] is False
    assert fbody["xp_awarded"] == 0
    assert fbody["mistake_category"] != "none"

    # 2. Check Debugging Intelligence reflects the real mistakes (all 3 unresolved bugs detected)
    intel_before = (await client.get("/api/v1/debugging/intelligence")).json()
    assert intel_before["total_submissions"] == 1
    assert intel_before["challenges_solved"] == 0
    assert len(intel_before["most_repeated_mistakes"]) == 3
    assert len(fbody["unresolved_bugs"]) == 3
    assert len(fbody["fixed_bugs"]) == 0

    # Operational API log is stored separately from submissions with correlation_id and no tokens
    api_logs = await db_manager.db["debug_api_logs"].find({}).to_list(length=50)
    assert len(api_logs) >= 1
    assert api_logs[-1]["correlation_id"] == fbody["correlation_id"]
    assert "authorization" not in api_logs[-1]

    # 2b. Partial fix: fix async/await and 404 return, leave HTTP 200 instead of 201 bug
    partial_server = ch["solution_files"]["server.js"].replace(
        "res.status(201).json(created);", "res.status(200).json(created);"
    )
    partial_r = await client.post(
        f"/api/v1/debugging/challenges/{cid}/submit",
        json={"files": {**ch["solution_files"], "server.js": partial_server}},
    )
    assert partial_r.status_code == 200
    part_body = partial_r.json()
    assert part_body["solved"] is False
    assert part_body["student_improved"] is True
    fixed_ids = {b["bug_id"] for b in part_body["fixed_bugs"]}
    unresolved_ids = {b["bug_id"] for b in part_body["unresolved_bugs"]}
    assert "missing_await_repo" in fixed_ids
    assert "wrong_status_201" in unresolved_ids

    # 3. Submit verified working solution -> passes on OnlineCompiler.io -> awards XP once
    pass_r = await client.post(
        f"/api/v1/debugging/challenges/{cid}/submit",
        json={"files": ch["solution_files"]},
    )
    assert pass_r.status_code == 200
    pbody = pass_r.json()
    assert pbody["solved"] is True
    assert pbody["passed"] == pbody["total"]
    assert pbody["xp_awarded"] == ch["xp"]
    assert "solution_files" in pbody
    assert len(pbody.get("bug_explanations", [])) >= 1
    assert len(pbody["unresolved_bugs"]) == 0

    # 4. Re-submitting awards 0 duplicate XP
    repeat_r = await client.post(
        f"/api/v1/debugging/challenges/{cid}/submit",
        json={"files": ch["solution_files"]},
    )
    assert repeat_r.status_code == 200
    assert repeat_r.json()["xp_awarded"] == 0

    # 5. Challenge submission history endpoint returns all attempts
    hist_r = await client.get(f"/api/v1/debugging/challenges/{cid}/submissions")
    assert hist_r.status_code == 200
    assert hist_r.json()["total"] == 4

    # 6. Intelligence reflects solved challenge, improved concepts, & difficulty progression
    intel_after = (await client.get("/api/v1/debugging/intelligence")).json()
    assert intel_after["challenges_solved"] == 1
    assert intel_after["difficulty_by_tech"]["node-express"] == "intermediate"
    assert len(intel_after["improvement_trend"]) == 4
    assert len(intel_after["improved_concepts"]) >= 1


@pytest.mark.asyncio
async def test_adaptive_generator_verification_gate(client: AsyncClient, monkeypatch):
    # Mock Groq returning a broken challenge where starter_files == solution_files -> must NOT be published
    async def fake_broken_json(*args, **kwargs):
        return {
            "title": "Broken Duplicate Challenge",
            "problem_description": "A test description that is long enough to pass schema validation.",
            "requirements": ["Req 1", "Req 2"],
            "expected_behaviour": "Should do something testable.",
            "learning_concept": "async_await",
            "mistake_category": "async_await_misuse",
            "evaluation_criteria": ["Crit 1", "Crit 2"],
            "related_concepts": ["Async", "Await"],
            "starter_files": {"server.js": "console.log('same')"},
            "solution_files": {"server.js": "console.log('same')"},
            "hidden_tests": {"t.test.js": "module.exports = () => {};"},
            "progressive_hints": ["H1", "H2", "H3", "H4"],
        }

    monkeypatch.setattr(groq_client, "is_configured", lambda: True)
    monkeypatch.setattr(groq_client, "chat_json", fake_broken_json)

    res = await client.post(
        "/api/v1/debugging/challenges/generate",
        json={"technology": "node-express", "force_new": True},
    )
    assert res.status_code == 200
    body = res.json()
    # Must fall back to a verified challenge and NEVER publish the broken one
    assert body["generated"] is False
    assert body["verified"] is True
    assert body["challenge"]["title"] != "Broken Duplicate Challenge"
    assert len(body.get("rag_sources", [])) >= 1


@pytest.mark.asyncio
async def test_rag_retrieval_dependency_validation_and_hint_analytics(client: AsyncClient, monkeypatch):
    monkeypatch.setattr(groq_client, "is_configured", lambda: False)

    # 1. RAG retrieves relevant MongoDB aggregation & filter docs
    chunks = await rag_service.retrieve_context(
        db_manager.db,
        technology="mongodb",
        topic="database_aggregation",
        concepts=["aggregation_pipelines", "query_filters"],
        mistake_categories=["mongodb_aggregation_pipeline"],
        top_k=4,
    )
    assert len(chunks) >= 2
    assert any("aggregation" in c["title"].lower() or "mongodb" in c["title"].lower() for c in chunks)

    # 2. Validation service rejects unsupported third-party dependencies
    bad_dep_candidate = {
        "technology": "node-express",
        "starter_files": {"server.js": "const axios = require('axios'); console.log(axios);"},
        "solution_files": {"server.js": "const axios = require('axios'); console.log('fixed');"},
        "hidden_tests": {"t.test.js": "module.exports = ({ test }) => { test('ok', () => {}); };"},
        "progressive_hints": ["1", "2", "3", "4"],
    }
    dep_ok, dep_reasons = validation_service.validate_supported_dependencies(bad_dep_candidate)
    assert dep_ok is False
    assert any("axios" in r for r in dep_reasons)

    # 3. Hint usage is persisted and surfaced in Debugging Intelligence
    cid = "dbg-fastapi-inventory-status"
    detail = (await client.get(f"/api/v1/debugging/challenges/{cid}")).json()
    await client.post(
        f"/api/v1/debugging/challenges/{cid}/hint",
        json={"files": detail["files"]},
    )
    intel = (await client.get("/api/v1/debugging/intelligence")).json()
    assert intel["hint_usage"]["total_hints_used"] == 1
    assert len(intel["hint_usage"]["hints_by_concept"]) == 1
