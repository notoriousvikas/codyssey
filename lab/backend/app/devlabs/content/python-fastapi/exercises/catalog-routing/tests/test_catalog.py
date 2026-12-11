from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_create_filter_and_fetch():
    r1 = client.post("/api/items", json={"name": "Mouse", "category": "gear", "price": 40})
    assert r1.status_code == 201
    item_id = r1.json()["id"]

    client.post("/api/items", json={"name": "Desk", "category": "furniture", "price": 250})
    client.post("/api/items", json={"name": "Pad", "category": "gear", "price": 15})

    gear = client.get("/api/items?category=gear&max_price=30")
    assert gear.status_code == 200
    assert len(gear.json()) == 1
    assert gear.json()[0]["name"] == "Pad"

    one = client.get(f"/api/items/{item_id}")
    assert one.status_code == 200
    assert one.json()["name"] == "Mouse"

    assert client.get("/api/items/99999").status_code == 404
