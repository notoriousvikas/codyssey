from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_auth_flow():
    assert client.get("/api/tasks").status_code == 401
    r = client.post("/api/auth/register", json={"email": "m1@py.dev", "password": "password123"})
    assert r.status_code == 201
    tok = client.post("/api/auth/login", json={"email": "m1@py.dev", "password": "password123"}).json()["token"]
    assert client.get("/api/tasks", headers={"Authorization": f"Bearer {tok}"}).status_code == 200
