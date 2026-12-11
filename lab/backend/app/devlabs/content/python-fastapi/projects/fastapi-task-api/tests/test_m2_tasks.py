from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def _tok(email):
    client.post("/api/auth/register", json={"email": email, "password": "password123"})
    return client.post("/api/auth/login", json={"email": email, "password": "password123"}).json()["token"]


def test_crud_filter_and_ownership():
    a = {"Authorization": f"Bearer {_tok('a@py.dev')}"}
    b = {"Authorization": f"Bearer {_tok('b@py.dev')}"}
    t1 = client.post("/api/tasks", json={"title": "Build API", "status": "todo"}, headers=a).json()
    client.post("/api/tasks", json={"title": "Done item", "status": "done"}, headers=a)

    done = client.get("/api/tasks?status=done", headers=a).json()
    assert len(done) == 1 and done[0]["title"] == "Done item"

    assert client.patch(f"/api/tasks/{t1['id']}", json={"status": "in_progress"}, headers=a).json()["status"] == "in_progress"
    assert client.get("/api/tasks", headers=b).json() == []
    assert client.patch(f"/api/tasks/{t1['id']}", json={"status": "done"}, headers=b).status_code in (403, 404)
    assert client.delete(f"/api/tasks/{t1['id']}", headers=b).status_code in (403, 404)
    assert client.delete(f"/api/tasks/{t1['id']}", headers=a).status_code == 200
