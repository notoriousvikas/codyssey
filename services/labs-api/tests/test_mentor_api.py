import os

os.environ["USE_IN_MEMORY_DB"] = "true"

import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.db.database import db_manager
from app.main import app


@pytest.fixture()
def client():
    settings.USE_IN_MEMORY_DB = True
    settings.GROQ_API_KEY = ""
    with TestClient(app) as c:
        yield c


def test_mentor_overview_grounded_in_actual_data(client: TestClient):
    res = client.get("/api/v1/mentor/overview")
    assert res.status_code == 200
    data = res.json()
    assert data["snapshot"]["user_id"]
    assert isinstance(data["insights"], list) and len(data["insights"]) >= 1
    assert isinstance(data["recommendations"], list)
    for rec in data["recommendations"]:
        assert rec["why_recommended"]
        assert rec["route"].startswith("/")


def test_mentor_roadmap_create_and_evolve(client: TestClient):
    res1 = client.get("/api/v1/mentor/roadmap")
    assert res1.status_code == 200
    assert res1.json()["career_goal"] == "Full Stack Developer"

    res2 = client.post(
        "/api/v1/mentor/roadmap",
        json={"career_goal": "Backend Engineer"},
    )
    assert res2.status_code == 200
    body = res2.json()
    assert body["career_goal"] == "Backend Engineer"
    assert len(body["steps"]) >= 4


def test_mentor_weekly_report(client: TestClient):
    res = client.get("/api/v1/mentor/weekly-report")
    assert res.status_code == 200
    body = res.json()
    assert 0 <= body["consistency_score"] <= 100
    assert isinstance(body["next_week_goals"], list)
    assert len(body["next_week_goals"]) >= 1


def test_mentor_chat_persistence_and_clear(client: TestClient):
    post_res = client.post(
        "/api/v1/mentor/chat",
        json={"message": "What should I focus on next?"},
    )
    assert post_res.status_code == 200
    chat_body = post_res.json()
    assert chat_body["user_message"]["role"] == "user"
    assert chat_body["mentor_message"]["role"] == "mentor"
    assert len(chat_body["mentor_message"]["content"]) > 10

    hist_res = client.get("/api/v1/mentor/chat")
    assert hist_res.status_code == 200
    assert len(hist_res.json()["messages"]) == 2

    del_res = client.delete("/api/v1/mentor/chat")
    assert del_res.status_code == 200

    hist_after = client.get("/api/v1/mentor/chat")
    assert hist_after.status_code == 200
    assert hist_after.json()["messages"] == []
