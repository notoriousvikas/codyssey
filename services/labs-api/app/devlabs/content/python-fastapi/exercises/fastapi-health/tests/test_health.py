from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "service": "campus-fastapi"}


def test_info_endpoint():
    r = client.get("/info")
    assert r.status_code == 200
    assert r.json() == {"title": "Campus FastAPI", "version": "1.0.0"}
