from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_register_login_me():
    r = client.post("/auth/register", json={"email": "py@campus.dev", "password": "secret123"})
    assert r.status_code == 201
    assert "password" not in r.json() and "password_hash" not in r.json()
    assert client.post("/auth/register", json={"email": "py@campus.dev", "password": "secret123"}).status_code == 409

    assert client.post("/auth/login", json={"email": "py@campus.dev", "password": "wrong"}).status_code == 401
    tok = client.post("/auth/login", json={"email": "py@campus.dev", "password": "secret123"}).json()["token"]
    assert client.get("/auth/me").status_code == 401
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 200
    assert me.json()["email"] == "py@campus.dev"
