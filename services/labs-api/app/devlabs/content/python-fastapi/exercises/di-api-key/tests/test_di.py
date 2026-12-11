from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_public_and_timing_header():
    r = client.get("/public")
    assert r.status_code == 200
    assert "x-process-time-ms" in {k.lower() for k in r.headers}


def test_private_auth_guards():
    assert client.get("/private").status_code == 401
    assert client.get("/private", headers={"X-API-Key": "wrong"}).status_code == 403
    ok = client.get("/private", headers={"X-API-Key": "fastapi-secret"})
    assert ok.status_code == 200
    assert ok.json() == {"access": "granted"}
