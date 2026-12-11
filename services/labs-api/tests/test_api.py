import pytest
from fastapi.testclient import TestClient
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.main import app


def test_dashboard_and_problems():
    with TestClient(app) as client:
        dash = client.get("/api/v1/progress/dashboard")
        assert dash.status_code == 200
        data = dash.json()
        assert data["student_name"] == "Aarav Sharma"
        assert len(data["lab_categories"]) == 8
        assert data["stats"]["total_problems"] >= 8

        probs = client.get("/api/v1/problems?difficulty=Easy")
        assert probs.status_code == 200
        p_data = probs.json()
        assert p_data["total"] >= 2

        detail = client.get("/api/v1/problems/two-sum")
        assert detail.status_code == 200
        assert detail.json()["title"] == "Two Sum"
        assert "python" in detail.json()["starter_code"]


def test_project_studio_endpoints():
    with TestClient(app) as client:
        projs = client.get("/api/v1/projects")
        assert projs.status_code == 200
        items = projs.json()
        assert len(items) == 10

        detail = client.get("/api/v1/projects/responsive-landing-page")
        assert detail.status_code == 200
        data = detail.json()
        assert "App.jsx" in data["files"]
        assert "components/Navbar.jsx" in data["files"]

        eval_res = client.post(
            "/api/v1/projects/responsive-landing-page/submit",
            json={"files": data["files"]},
        )
        assert eval_res.status_code == 200
        assert eval_res.json()["percentage"] == 100
        assert eval_res.json()["passed"] is True


def test_labs_and_query_runners():
    with TestClient(app) as client:
        fe_labs = client.get("/api/v1/labs?category=frontend")
        assert fe_labs.status_code == 200
        assert len(fe_labs.json()) >= 4

        sql_res = client.post(
            "/api/v1/labs/database/query",
            json={"engine": "sql", "query": "SELECT name, xp FROM students ORDER BY xp DESC;"},
        )
        assert sql_res.status_code == 200
        assert sql_res.json()["success"] is True
        assert len(sql_res.json()["rows"]) == 4

        api_res = client.post(
            "/api/v1/labs/backend/request",
            json={"code": "@app.get('/items')", "method": "GET", "url": "/items", "headers": {}},
        )
        assert api_res.status_code == 200
        assert api_res.json()["status_code"] == 200
