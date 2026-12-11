"""End-to-end tests for the redesigned Developer Labs module."""
import os
import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

os.environ["USE_IN_MEMORY_DB"] = "true"

from app.core.config import settings
from app.db.database import db_manager
from app.devlabs import loader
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
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    await db_manager.disconnect()


@pytest.mark.asyncio
async def test_existing_campus_routes_intact(client: AsyncClient):
    h = await client.get("/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"

    d = await client.get("/api/v1/progress/dashboard")
    assert d.status_code == 200
    p = await client.get("/api/v1/problems")
    assert p.status_code == 200
    assert len(p.json()["items"]) > 0


@pytest.mark.asyncio
async def test_devlabs_catalogue_and_technologies(client: AsyncClient):
    dash = await client.get("/api/v1/devlabs/dashboard")
    assert dash.status_code == 200
    cat_ids = [c["id"] for c in dash.json()["categories"]]
    assert cat_ids == ["backend", "frontend", "database", "dsa", "fullstack"]

    techs = await client.get("/api/v1/devlabs/technologies?category=backend")
    assert techs.status_code == 200
    ids = {t["id"] for t in techs.json()}
    assert {"node-express", "python-fastapi"}.issubset(ids)

    node_detail = await client.get("/api/v1/devlabs/technologies/node-express")
    assert node_detail.status_code == 200
    assert len(node_detail.json()["roadmap"]) == 16
    assert "products-api" in node_detail.json()["projects"]
    assert "auth-api" in node_detail.json()["projects"]
    assert "task-manager-api" in node_detail.json()["projects"]

    py_detail = await client.get("/api/v1/devlabs/technologies/python-fastapi")
    assert py_detail.status_code == 200
    assert len(py_detail.json()["roadmap"]) == 13
    assert "fastapi-task-api" in py_detail.json()["projects"]


@pytest.mark.asyncio
async def test_workspace_persistence_and_real_execution(client: AsyncClient):
    # Save custom file and verify it persists across GET
    save_r = await client.put(
        "/api/v1/devlabs/workspace/node-express/exercise/express-health",
        json={"files": {"server.js": "// saved draft"}},
    )
    assert save_r.status_code == 200

    loaded = await client.get("/api/v1/devlabs/workspace/node-express/exercise/express-health")
    assert loaded.status_code == 200
    assert loaded.json()["files"]["server.js"] == "// saved draft"

    # Reset restores starter
    reset = await client.post("/api/v1/devlabs/workspace/node-express/exercise/express-health/reset")
    assert reset.status_code == 200
    assert "express" in reset.json()["files"]["server.js"]

    # Failing starter awards 0 XP
    fail_r = await client.post(
        "/api/v1/devlabs/workspace/node-express/exercise/express-health/test",
        json={"files": reset.json()["files"]},
    )
    assert fail_r.status_code == 200
    assert fail_r.json()["all_passed"] is False
    assert fail_r.json()["xp_awarded"] == 0

    # Working solution passes on OnlineCompiler.io and awards XP once
    sol = loader.get_tech("node-express")["exercises"]["express-health"]["solution_files"]
    pass_r = await client.post(
        "/api/v1/devlabs/workspace/node-express/exercise/express-health/test",
        json={"files": sol},
    )
    assert pass_r.status_code == 200
    body = pass_r.json()
    assert body["all_passed"] is True
    assert body["xp_awarded"] == 40
    assert "explanation" in body

    # Re-submitting awards 0 duplicate XP
    repeat = await client.post(
        "/api/v1/devlabs/workspace/node-express/exercise/express-health/test",
        json={"files": sol},
    )
    assert repeat.status_code == 200
    assert repeat.json()["xp_awarded"] == 0


@pytest.mark.asyncio
async def test_database_lab_real_mongodb(client: AsyncClient):
    ov = await client.get("/api/v1/devlabs/database/overview")
    assert ov.status_code == 200
    assert ov.json()["db_online"] is True
    names = {c["name"] for c in ov.json()["collections"]}
    assert {"users", "products", "orders", "courses"}.issubset(names)

    q = await client.post(
        "/api/v1/devlabs/database/query",
        json={"query": 'db.users.find({ plan: "pro" }).limit(5)'},
    )
    assert q.status_code == 200
    assert q.json()["ok"] is True
    assert q.json()["count"] == 5

    sub = await client.post(
        "/api/v1/devlabs/database/challenges/find-all-pro/submit",
        json={"query": 'db.users.find({ plan: "pro", active: true })'},
    )
    assert sub.status_code == 200
    assert sub.json()["passed"] is True
    assert sub.json()["xp_awarded"] == 20
