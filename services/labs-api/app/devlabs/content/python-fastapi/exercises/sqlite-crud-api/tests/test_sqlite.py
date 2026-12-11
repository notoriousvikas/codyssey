from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_full_sqlite_crud():
    c = client.post("/api/books", json={"title": "DDIA", "author": "Martin Kleppmann"})
    assert c.status_code == 201
    bid = c.json()["id"]

    assert any(b["id"] == bid for b in client.get("/api/books").json())
    assert client.get(f"/api/books/{bid}").json()["author"] == "Martin Kleppmann"

    u = client.put(f"/api/books/{bid}", json={"title": "DDIA 2nd Ed", "author": "Martin Kleppmann"})
    assert u.status_code == 200
    assert u.json()["title"] == "DDIA 2nd Ed"

    d = client.delete(f"/api/books/{bid}")
    assert d.status_code == 200
    assert client.get(f"/api/books/{bid}").status_code == 404
