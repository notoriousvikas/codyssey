from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_valid_order_with_coupon():
    r = client.post("/api/orders", json={
        "customer_email": "Alex@Campus.DEV",
        "items": [{"sku": "KB-1", "qty": 2, "unit_price": 50.0}],
        "coupon_code": "CAMPUS10",
    })
    assert r.status_code == 201
    assert r.json() == {"customer_email": "alex@campus.dev", "item_count": 2, "total": 90.0}


def test_rejects_empty_items_and_bad_email():
    assert client.post("/api/orders", json={"customer_email": "bad", "items": [{"sku": "A", "qty": 1, "unit_price": 10}]}).status_code == 422
    assert client.post("/api/orders", json={"customer_email": "a@b.com", "items": []}).status_code == 422
    assert client.post("/api/orders", json={"customer_email": "a@b.com", "items": [{"sku": "A", "qty": 0, "unit_price": 10}]}).status_code == 422
