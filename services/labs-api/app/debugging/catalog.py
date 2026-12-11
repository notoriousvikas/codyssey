"""Curated, verified debugging challenges across Node.js + Express, Python + FastAPI, and MongoDB.

Every challenge contains:
- Intentionally buggy starter_files (realistic multi-line code, not toy typos)
- Verified solution_files (kept strictly server-side until solved or explicit review)
- Hidden automated test suites (run via existing devlabs runner / mongo_lab)
- 4-level progressive hints (Direction -> Narrow down -> Debugging guidance -> Small code clue)
"""
from __future__ import annotations

from typing import Any, Dict, List

CURATED_CHALLENGES: List[Dict[str, Any]] = [
    # =========================================================================
    # NODE.JS + EXPRESS (Beginner, Intermediate, Advanced)
    # =========================================================================
    {
        "id": "dbg-node-products-async",
        "title": "Fix the Express Product API",
        "technology": "node-express",
        "lab_category": "backend",
        "difficulty": "beginner",
        "learning_concept": "async_await",
        "mistake_category": "async_await_misuse",
        "xp": 50,
        "problem_description": (
            "An Express product catalog API is supposed to fetch products from an async repository "
            "and support creating new products. Right now, `GET /api/products` returns an empty object `{}` "
            "instead of the product list, `GET /api/products/:id` crashes the server with a headers-already-sent "
            "error when a product is missing, and `POST /api/products` returns the wrong HTTP status code."
        ),
        "requirements": [
            "GET /api/products returns HTTP 200 with `{ count, items }` where `items` is the resolved array of products.",
            "GET /api/products/:id returns HTTP 200 with the matching product, or HTTP 404 `{ error: 'Product not found' }` without crashing.",
            "POST /api/products validates `name` and numeric `price > 0`, persists the product asynchronously, and returns HTTP 201 with the created product.",
        ],
        "expected_behaviour": (
            "All product endpoints properly await asynchronous repository calls, return early on error responses, "
            "and respond with REST-compliant HTTP status codes."
        ),
        "evaluation_criteria": [
            "Async repository calls are awaited before sending responses.",
            "Missing product lookup returns 404 and terminates handler execution.",
            "Creating a valid product returns 201 with the persisted record.",
        ],
        "related_concepts": ["async/await", "Promises", "Early return in Express", "HTTP 201 vs 200"],
        "entry": "server.js",
        "needs_mongo": False,
        "starter_files": {
            "repo.js": """const products = [
  { id: "p1", name: "Mechanical Keyboard", price: 120, inStock: true },
  { id: "p2", name: "USB-C Dock", price: 85, inStock: true },
  { id: "p3", name: "27-inch Monitor", price: 310, inStock: false },
];

async function findAll() {
  return new Promise((resolve) => setTimeout(() => resolve([...products]), 15));
}

async function findById(id) {
  return new Promise((resolve) =>
    setTimeout(() => resolve(products.find((p) => p.id === id) || null), 10)
  );
}

async function createProduct({ name, price }) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const item = { id: `p${products.length + 1}`, name, price, inStock: true };
      products.push(item);
      resolve(item);
    }, 10);
  });
}

module.exports = { findAll, findById, createProduct };
""",
            "server.js": """const express = require("express");
const repo = require("./repo");

const app = express();
app.use(express.json());

// BUG 1: Async repository result is not handled properly
app.get("/api/products", (req, res) => {
  const items = repo.findAll();
  res.json({ count: items.length, items });
});

// BUG 2: Missing await AND missing return on 404 branch
app.get("/api/products/:id", async (req, res) => {
  const product = repo.findById(req.params.id);
  if (!product) {
    res.status(404).json({ error: "Product not found" });
  }
  res.json(product);
});

// BUG 3: Wrong status code and missing await
app.post("/api/products", async (req, res) => {
  const { name, price } = req.body || {};
  if (!name || typeof price !== "number" || price <= 0) {
    return res.status(400).json({ error: "Valid name and positive price required" });
  }
  const created = repo.createProduct({ name, price });
  res.status(200).json(created);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Product API listening on ${PORT}`));
""",
        },
        "solution_files": {
            "repo.js": """const products = [
  { id: "p1", name: "Mechanical Keyboard", price: 120, inStock: true },
  { id: "p2", name: "USB-C Dock", price: 85, inStock: true },
  { id: "p3", name: "27-inch Monitor", price: 310, inStock: false },
];

async function findAll() {
  return new Promise((resolve) => setTimeout(() => resolve([...products]), 15));
}

async function findById(id) {
  return new Promise((resolve) =>
    setTimeout(() => resolve(products.find((p) => p.id === id) || null), 10)
  );
}

async function createProduct({ name, price }) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const item = { id: `p${products.length + 1}`, name, price, inStock: true };
      products.push(item);
      resolve(item);
    }, 10);
  });
}

module.exports = { findAll, findById, createProduct };
""",
            "server.js": """const express = require("express");
const repo = require("./repo");

const app = express();
app.use(express.json());

app.get("/api/products", async (req, res) => {
  const items = await repo.findAll();
  res.json({ count: items.length, items });
});

app.get("/api/products/:id", async (req, res) => {
  const product = await repo.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }
  res.json(product);
});

app.post("/api/products", async (req, res) => {
  const { name, price } = req.body || {};
  if (!name || typeof price !== "number" || price <= 0) {
    return res.status(400).json({ error: "Valid name and positive price required" });
  }
  const created = await repo.createProduct({ name, price });
  res.status(201).json(created);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Product API listening on ${PORT}`));
""",
        },
        "hidden_tests": {
            "products.test.js": """module.exports = ({ test, api, assert }) => {
  test("GET /api/products resolves and returns all seeded products", async () => {
    const r = await api.get("/api/products");
    assert.strictEqual(r.status, 200);
    assert.strictEqual(Array.isArray(r.body.items), true);
    assert.strictEqual(r.body.count, 3);
    assert.strictEqual(r.body.items[0].id, "p1");
  });

  test("GET /api/products/:id returns matching product", async () => {
    const r = await api.get("/api/products/p2");
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.name, "USB-C Dock");
  });

  test("GET /api/products/:id returns 404 without crashing for unknown id", async () => {
    const r = await api.get("/api/products/does-not-exist");
    assert.strictEqual(r.status, 404);
    assert.strictEqual(r.body.error, "Product not found");
  });

  test("POST /api/products creates a product and returns 201", async () => {
    const r = await api.post("/api/products", { name: "Desk Lamp", price: 45 });
    assert.strictEqual(r.status, 201);
    assert.strictEqual(r.body.name, "Desk Lamp");
    assert.strictEqual(r.body.price, 45);
    assert.ok(r.body.id);
  });
};
""",
        },
        "progressive_hints": [
            "Check how your route handlers interact with the repository functions in `repo.js`. Are the results actually resolved before `res.json()` runs?",
            "Look at all three handlers in `server.js`: `repo.findAll()`, `repo.findById()`, and `repo.createProduct()` all return Promises, and one error branch keeps executing after sending a 404.",
            "In JavaScript, calling an `async` function without `await` gives you a pending Promise (which serializes to `{}`). Also, sending `res.status(404).json(...)` does not stop the function unless you `return`, and REST resource creation expects HTTP 201.",
            "Make the GET handler `async`, add `await` before each `repo.*()` call (e.g. `const items = await repo.findAll();`), add `return` on the 404 line, and use `res.status(201)` in POST.",
        ],
        "source": "curated",
        "verified": True,
    },
    {
        "id": "dbg-node-middleware-params",
        "title": "Fix Express Middleware & Request Parsing",
        "technology": "node-express",
        "lab_category": "backend",
        "difficulty": "intermediate",
        "learning_concept": "middleware_error_handling",
        "mistake_category": "middleware_error_handling",
        "xp": 75,
        "problem_description": (
            "A student-enrollment Express service has three subtle bugs: updating a student's track "
            "reads the wrong request object (`req.params` vs `req.body`), an async validation middleware "
            "swallows errors instead of forwarding them to Express, and the global error handler never "
            "runs because its function signature is invalid."
        ),
        "requirements": [
            "PATCH /api/students/:id reads `id` from `req.params` and `track` from `req.body`, returning 200 with the updated student.",
            "Requests with an unsupported `track` (not in ['backend', 'frontend', 'database']) return HTTP 400 with `{ error: 'Invalid track' }` via the error handler.",
            "The global error-handling middleware catches forwarded errors and returns JSON `{ error: err.message }` with `err.status || 500`.",
        ],
        "expected_behaviour": (
            "Middleware properly validates incoming bodies, forwards errors with `next(err)`, "
            "and the 4-argument Express error handler formats all errors consistently."
        ),
        "evaluation_criteria": [
            "Route distinguishes `req.params.id` and `req.body.track`.",
            "Error middleware uses `(err, req, res, next)` signature.",
            "Invalid track triggers 400 JSON error without hanging the request.",
        ],
        "related_concepts": ["req.params vs req.body", "next(err)", "4-arg Express Error Middleware"],
        "entry": "server.js",
        "needs_mongo": False,
        "starter_files": {
            "server.js": """const express = require("express");
const app = express();
app.use(express.json());

const VALID_TRACKS = new Set(["backend", "frontend", "database"]);
const students = new Map([
  ["s1", { id: "s1", name: "Riya", track: "frontend" }],
  ["s2", { id: "s2", name: "Kabir", track: "backend" }],
]);

// Validation middleware
function validateTrack(req, res, next) {
  const track = req.params.track; // BUG: reading from params instead of body
  if (!track || !VALID_TRACKS.has(track)) {
    const err = new Error("Invalid track");
    err.status = 400;
    return err; // BUG: returning error instead of calling next(err)
  }
  next();
}

app.get("/api/students/:id", (req, res) => {
  const s = students.get(req.params.id);
  if (!s) return res.status(404).json({ error: "Student not found" });
  res.json(s);
});

app.patch("/api/students/:id", validateTrack, (req, res) => {
  const s = students.get(req.body.id); // BUG: reading id from body instead of params
  if (!s) return res.status(404).json({ error: "Student not found" });
  s.track = req.body.track;
  res.json(s);
});

// BUG: Missing 4th parameter `next` so Express does not recognize this as an error handler
app.use((err, req, res) => {
  res.status(err.status || 500).json({ error: err.message || "Internal error" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Students API listening on ${PORT}`));
""",
        },
        "solution_files": {
            "server.js": """const express = require("express");
const app = express();
app.use(express.json());

const VALID_TRACKS = new Set(["backend", "frontend", "database"]);
const students = new Map([
  ["s1", { id: "s1", name: "Riya", track: "frontend" }],
  ["s2", { id: "s2", name: "Kabir", track: "backend" }],
]);

function validateTrack(req, res, next) {
  const track = req.body && req.body.track;
  if (!track || !VALID_TRACKS.has(track)) {
    const err = new Error("Invalid track");
    err.status = 400;
    return next(err);
  }
  next();
}

app.get("/api/students/:id", (req, res) => {
  const s = students.get(req.params.id);
  if (!s) return res.status(404).json({ error: "Student not found" });
  res.json(s);
});

app.patch("/api/students/:id", validateTrack, (req, res) => {
  const s = students.get(req.params.id);
  if (!s) return res.status(404).json({ error: "Student not found" });
  s.track = req.body.track;
  res.json(s);
});

app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.message || "Internal error" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Students API listening on ${PORT}`));
""",
        },
        "hidden_tests": {
            "students.test.js": """module.exports = ({ test, api, assert }) => {
  test("PATCH /api/students/:id updates track using params.id and body.track", async () => {
    const r = await api.patch("/api/students/s1", { track: "database" });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.id, "s1");
    assert.strictEqual(r.body.track, "database");
  });

  test("PATCH /api/students/:id rejects invalid track with 400 JSON via error middleware", async () => {
    const r = await api.patch("/api/students/s1", { track: "quantum" });
    assert.strictEqual(r.status, 400);
    assert.strictEqual(r.body.error, "Invalid track");
  });

  test("PATCH /api/students/:id returns 404 for unknown student id", async () => {
    const r = await api.patch("/api/students/unknown", { track: "backend" });
    assert.strictEqual(r.status, 404);
    assert.strictEqual(r.body.error, "Student not found");
  });
};
""",
        },
        "progressive_hints": [
            "Trace a `PATCH /api/students/s1` request with `{ \"track\": \"database\" }` from middleware to route handler to error handler.",
            "Check where `track` and `id` are being read in `validateTrack` and the `PATCH` route, and check how Express identifies error-handling middleware.",
            "Express requires `next(err)` to pass an error down the chain (simply returning `err` hangs the request), and Express inspects `fn.length === 4` to register an error handler `(err, req, res, next)`.",
            "Read `req.body?.track` in `validateTrack`, call `return next(err);`, read `req.params.id` in PATCH, and add `next` to `app.use((err, req, res, next) => ...)`.",
        ],
        "source": "curated",
        "verified": True,
    },
    {
        "id": "dbg-node-auth-race",
        "title": "Fix Auth Guard & Checkout Race Condition",
        "technology": "node-express",
        "lab_category": "backend",
        "difficulty": "advanced",
        "learning_concept": "concurrency_and_race_conditions",
        "mistake_category": "race_condition_concurrency",
        "xp": 110,
        "problem_description": (
            "An inventory checkout API has two critical production bugs: (1) an authorization bug where "
            "any logged-in user can access admin restock endpoints because the role check is inverted, and "
            "(2) a classic check-then-act race condition in `POST /api/checkout` where two concurrent "
            "requests for the last item in stock both succeed and drive stock negative."
        ),
        "requirements": [
            "POST /api/admin/restock requires header `x-role: admin`; non-admin callers receive HTTP 403 `{ error: 'Forbidden' }` and missing role receives HTTP 401.",
            "POST /api/checkout `{ itemId, qty }` atomically reserves stock so concurrent requests cannot oversell past 0.",
            "When stock is insufficient, POST /api/checkout returns HTTP 409 `{ error: 'Insufficient stock' }`.",
        ],
        "expected_behaviour": (
            "Admin endpoints strictly enforce authentication (401) and authorization (403), and concurrent "
            "checkout calls never allow stock to drop below zero."
        ),
        "evaluation_criteria": [
            "401 returned when x-role header is missing; 403 when x-role !== 'admin'.",
            "Concurrent checkout requests for the last unit result in one 200 and one 409.",
            "Remaining stock is never negative.",
        ],
        "related_concepts": ["Check-then-act Race Conditions", "Atomic Reservations", "401 vs 403 Authorization"],
        "entry": "server.js",
        "needs_mongo": False,
        "starter_files": {
            "server.js": """const express = require("express");
const app = express();
app.use(express.json());

const inventory = {
  "gpu-1": { id: "gpu-1", name: "RTX Lab Card", stock: 1 },
};

const simulatePayment = () => new Promise((r) => setTimeout(r, 40));

function requireAdmin(req, res, next) {
  const role = req.headers["x-role"];
  if (!role) return res.status(401).json({ error: "Unauthorized" });
  // BUG 1: Inverted authorization condition
  if (role === "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}

app.get("/api/inventory/:id", (req, res) => {
  const item = inventory[req.params.id];
  if (!item) return res.status(404).json({ error: "Not found" });
  res.json(item);
});

app.post("/api/admin/restock", requireAdmin, (req, res) => {
  const { itemId, qty } = req.body || {};
  const item = inventory[itemId];
  if (!item || typeof qty !== "number" || qty <= 0) {
    return res.status(400).json({ error: "Invalid restock payload" });
  }
  item.stock += qty;
  res.json(item);
});

// BUG 2: Check-then-act across an await boundary allows overselling
app.post("/api/checkout", async (req, res) => {
  const { itemId, qty = 1 } = req.body || {};
  const item = inventory[itemId];
  if (!item) return res.status(404).json({ error: "Not found" });
  if (item.stock < qty) {
    return res.status(409).json({ error: "Insufficient stock" });
  }
  await simulatePayment();
  item.stock -= qty;
  res.json({ ok: true, remaining: item.stock });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Checkout API listening on ${PORT}`));
""",
        },
        "solution_files": {
            "server.js": """const express = require("express");
const app = express();
app.use(express.json());

const inventory = {
  "gpu-1": { id: "gpu-1", name: "RTX Lab Card", stock: 1 },
};

const simulatePayment = () => new Promise((r) => setTimeout(r, 40));

function requireAdmin(req, res, next) {
  const role = req.headers["x-role"];
  if (!role) return res.status(401).json({ error: "Unauthorized" });
  if (role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}

app.get("/api/inventory/:id", (req, res) => {
  const item = inventory[req.params.id];
  if (!item) return res.status(404).json({ error: "Not found" });
  res.json(item);
});

app.post("/api/admin/restock", requireAdmin, (req, res) => {
  const { itemId, qty } = req.body || {};
  const item = inventory[itemId];
  if (!item || typeof qty !== "number" || qty <= 0) {
    return res.status(400).json({ error: "Invalid restock payload" });
  }
  item.stock += qty;
  res.json(item);
});

app.post("/api/checkout", async (req, res) => {
  const { itemId, qty = 1 } = req.body || {};
  const item = inventory[itemId];
  if (!item) return res.status(404).json({ error: "Not found" });
  if (item.stock < qty) {
    return res.status(409).json({ error: "Insufficient stock" });
  }
  // Reserve synchronously before awaiting async payment
  item.stock -= qty;
  try {
    await simulatePayment();
    res.json({ ok: true, remaining: item.stock });
  } catch (err) {
    item.stock += qty;
    res.status(500).json({ error: "Payment failed" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Checkout API listening on ${PORT}`));
""",
        },
        "hidden_tests": {
            "checkout.test.js": """module.exports = ({ test, api, assert }) => {
  test("Admin restock rejects missing role with 401 and student role with 403", async () => {
    const r1 = await api.post("/api/admin/restock", { itemId: "gpu-1", qty: 1 });
    assert.strictEqual(r1.status, 401);
    const r2 = await api.post("/api/admin/restock", { itemId: "gpu-1", qty: 1 }, { headers: { "x-role": "student" } });
    assert.strictEqual(r2.status, 403);
  });

  test("Concurrent checkouts for last item cannot oversell", async () => {
    const [a, b] = await Promise.all([
      api.post("/api/checkout", { itemId: "gpu-1", qty: 1 }),
      api.post("/api/checkout", { itemId: "gpu-1", qty: 1 }),
    ]);
    const statuses = [a.status, b.status].sort();
    assert.deepStrictEqual(statuses, [200, 409]);
    const inv = await api.get("/api/inventory/gpu-1");
    assert.strictEqual(inv.body.stock, 0);
  });

  test("Admin role can restock inventory", async () => {
    const r = await api.post("/api/admin/restock", { itemId: "gpu-1", qty: 2 }, { headers: { "x-role": "admin" } });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.stock, 2);
  });
};
""",
        },
        "progressive_hints": [
            "Think about what happens when two requests enter `/api/checkout` at the exact same moment while `simulatePayment()` is pending, and check who `requireAdmin` is blocking.",
            "In `requireAdmin`, inspect the comparison on `role`. In `/api/checkout`, look at whether `item.stock` is checked before the `await` and decremented only after the `await`.",
            "Because Node.js is single-threaded between `await` points, checking `item.stock < qty` and decrementing `item.stock -= qty` synchronously *before* `await simulatePayment()` prevents interleaving (and you can restore stock in a `catch` block if payment fails).",
            "Change `if (role === \"admin\")` to `if (role !== \"admin\")`, and move `item.stock -= qty;` right before `await simulatePayment();`.",
        ],
        "source": "curated",
        "verified": True,
    },
    # =========================================================================
    # PYTHON + FASTAPI (Beginner, Intermediate, Advanced)
    # =========================================================================
    {
        "id": "dbg-fastapi-inventory-status",
        "title": "Fix the FastAPI Inventory Endpoint",
        "technology": "python-fastapi",
        "lab_category": "backend",
        "difficulty": "beginner",
        "learning_concept": "routing_and_status_codes",
        "mistake_category": "wrong_http_status",
        "xp": 50,
        "problem_description": (
            "A FastAPI inventory service has broken endpoints: `GET /items/{item_id}` returns `200 OK` "
            "with a dictionary instead of raising a proper `404` when an item does not exist, `POST /items` "
            "returns `200` instead of `201`, and `GET /items` forgets to return the response payload."
        ),
        "requirements": [
            "GET /items returns HTTP 200 with `{ 'items': [...], 'count': N }`.",
            "GET /items/{item_id} returns HTTP 200 with the item, or raises HTTPException(404, detail='Item not found').",
            "POST /items creates a new item and returns HTTP 201 with the created item.",
        ],
        "expected_behaviour": (
            "All FastAPI routes return proper status codes, raise HTTPException for missing resources, "
            "and return non-null JSON payloads."
        ),
        "evaluation_criteria": [
            "GET /items returns `{items, count}` rather than null.",
            "Unknown item raises HTTPException(status_code=404).",
            "POST /items declares `status_code=201`.",
        ],
        "related_concepts": ["FastAPI status_code", "HTTPException", "Return statements"],
        "entry": "uvicorn:app.main:app",
        "needs_mongo": False,
        "starter_files": {
            "app/main.py": """from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()

ITEMS = {
    "i1": {"id": "i1", "name": "Oscilloscope", "qty": 4},
    "i2": {"id": "i2", "name": "Logic Analyzer", "qty": 9},
}


class ItemCreate(BaseModel):
    name: str
    qty: int


@app.get("/items")
def list_items():
    payload = {"items": list(ITEMS.values()), "count": len(ITEMS)}
    # BUG 1: Forgot to return payload


@app.get("/items/{item_id}")
def get_item(item_id: str):
    item = ITEMS.get(item_id)
    if not item:
        # BUG 2: Returning dict gives HTTP 200 instead of 404
        return {"detail": "Item not found"}
    return item


# BUG 3: Missing status_code=201
@app.post("/items")
def create_item(body: ItemCreate):
    new_id = f"i{len(ITEMS) + 1}"
    item = {"id": new_id, "name": body.name, "qty": body.qty}
    ITEMS[new_id] = item
    return item
""",
        },
        "solution_files": {
            "app/main.py": """from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()

ITEMS = {
    "i1": {"id": "i1", "name": "Oscilloscope", "qty": 4},
    "i2": {"id": "i2", "name": "Logic Analyzer", "qty": 9},
}


class ItemCreate(BaseModel):
    name: str
    qty: int


@app.get("/items")
def list_items():
    payload = {"items": list(ITEMS.values()), "count": len(ITEMS)}
    return payload


@app.get("/items/{item_id}")
def get_item(item_id: str):
    item = ITEMS.get(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@app.post("/items", status_code=201)
def create_item(body: ItemCreate):
    new_id = f"i{len(ITEMS) + 1}"
    item = {"id": new_id, "name": body.name, "qty": body.qty}
    ITEMS[new_id] = item
    return item
""",
        },
        "hidden_tests": {
            "test_inventory.py": """from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_list_items_returns_payload():
    r = client.get("/items")
    assert r.status_code == 200
    body = r.json()
    assert isinstance(body, dict)
    assert body["count"] >= 2
    assert len(body["items"]) == body["count"]


def test_missing_item_returns_404():
    r = client.get("/items/nonexistent")
    assert r.status_code == 404
    assert r.json()["detail"] == "Item not found"


def test_create_item_returns_201():
    r = client.post("/items", json={"name": "Soldering Iron", "qty": 3})
    assert r.status_code == 201
    assert r.json()["name"] == "Soldering Iron"
""",
        },
        "progressive_hints": [
            "Inspect what each FastAPI endpoint returns and what HTTP status code FastAPI sends by default.",
            "Check `list_items` for a missing return, `get_item` for how errors are signaled in FastAPI, and `@app.post('/items')` for its status code.",
            "FastAPI functions that don't `return` produce `null`; returning a dict always sends HTTP 200 unless you `raise HTTPException(status_code=404, ...)`; POST creation routes should set `status_code=201` in the decorator.",
            "Add `return payload` in `list_items`, replace `return {'detail': ...}` with `raise HTTPException(status_code=404, detail='Item not found')`, and use `@app.post('/items', status_code=201)`.",
        ],
        "source": "curated",
        "verified": True,
    },
    {
        "id": "dbg-fastapi-pydantic-di",
        "title": "Fix FastAPI Pydantic Validation & Dependency Injection",
        "technology": "python-fastapi",
        "lab_category": "backend",
        "difficulty": "intermediate",
        "learning_concept": "dependency_injection",
        "mistake_category": "dependency_injection_error",
        "xp": 80,
        "problem_description": (
            "A FastAPI order creation service fails both security and validation checks: the API-key "
            "dependency is not wired with `Depends()`, allowing unauthenticated requests through or failing "
            "with a 422 query-parameter error, and the `OrderCreate` Pydantic model accepts negative "
            "prices and zero quantities."
        ),
        "requirements": [
            "POST /orders requires header `X-API-Key: secret-lab-key` via a FastAPI dependency (`Depends`), returning 401 when missing or invalid.",
            "OrderCreate validates `item: str` (min_length=2), `quantity: int` (> 0), and `unit_price: float` (> 0), returning 422 on invalid input.",
            "Valid authenticated POST /orders returns HTTP 201 with `{ item, quantity, unit_price, total }` where `total = round(quantity * unit_price, 2)`.",
        ],
        "expected_behaviour": (
            "FastAPI injects the header verification dependency cleanly, rejects bad payloads with 422, "
            "and computes order totals accurately."
        ),
        "evaluation_criteria": [
            "Dependency uses `Depends(verify_api_key)` and `Header(default=None)`.",
            "Pydantic `Field` constraints reject `quantity <= 0` and `unit_price <= 0`.",
            "Valid request returns 201 with accurate `total`.",
        ],
        "related_concepts": ["FastAPI Depends()", "Header()", "Pydantic Field(gt=0)"],
        "entry": "uvicorn:app.main:app",
        "needs_mongo": False,
        "starter_files": {
            "app/main.py": """from typing import Optional
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()

API_KEY = "secret-lab-key"


def verify_api_key(x_api_key: Optional[str] = Header(default=None)) -> str:
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")
    return x_api_key


class OrderCreate(BaseModel):
    # BUG 1: Missing validation constraints on item, quantity, and unit_price
    item: str
    quantity: int
    unit_price: float


# BUG 2: `api_key` is declared as a plain query param instead of using Depends(verify_api_key)
@app.post("/orders", status_code=201)
def create_order(body: OrderCreate, api_key: str = verify_api_key):
    total = round(body.quantity * body.unit_price, 2)
    return {
        "item": body.item,
        "quantity": body.quantity,
        "unit_price": body.unit_price,
        "total": total,
    }
""",
        },
        "solution_files": {
            "app/main.py": """from typing import Optional
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()

API_KEY = "secret-lab-key"


def verify_api_key(x_api_key: Optional[str] = Header(default=None)) -> str:
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")
    return x_api_key


class OrderCreate(BaseModel):
    item: str = Field(..., min_length=2)
    quantity: int = Field(..., gt=0)
    unit_price: float = Field(..., gt=0)


@app.post("/orders", status_code=201)
def create_order(body: OrderCreate, api_key: str = Depends(verify_api_key)):
    total = round(body.quantity * body.unit_price, 2)
    return {
        "item": body.item,
        "quantity": body.quantity,
        "unit_price": body.unit_price,
        "total": total,
    }
""",
        },
        "hidden_tests": {
            "test_orders.py": """from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_missing_or_wrong_api_key_returns_401():
    r1 = client.post("/orders", json={"item": "Cable", "quantity": 2, "unit_price": 9.5})
    assert r1.status_code == 401
    r2 = client.post(
        "/orders",
        headers={"X-API-Key": "wrong"},
        json={"item": "Cable", "quantity": 2, "unit_price": 9.5},
    )
    assert r2.status_code == 401


def test_invalid_payload_returns_422():
    r = client.post(
        "/orders",
        headers={"X-API-Key": "secret-lab-key"},
        json={"item": "A", "quantity": 0, "unit_price": -5},
    )
    assert r.status_code == 422


def test_valid_order_returns_201_and_total():
    r = client.post(
        "/orders",
        headers={"X-API-Key": "secret-lab-key"},
        json={"item": "USB Hub", "quantity": 3, "unit_price": 19.99},
    )
    assert r.status_code == 201
    assert r.json()["total"] == 59.97
""",
        },
        "progressive_hints": [
            "Check how FastAPI knows that a parameter should be resolved by calling a dependency function rather than treated as a query parameter.",
            "Look at the `OrderCreate` Pydantic fields and the `api_key` parameter in `create_order`.",
            "Passing `verify_api_key` directly as a default value does not invoke FastAPI's dependency injection—you must wrap it in `Depends(...)`. For Pydantic numeric/string bounds, use `Field(gt=0)` and `Field(min_length=2)`.",
            "Use `api_key: str = Depends(verify_api_key)` and annotate fields like `quantity: int = Field(..., gt=0)`.",
        ],
        "source": "curated",
        "verified": True,
    },
    {
        "id": "dbg-fastapi-async-pagination",
        "title": "Fix Async FastAPI Coroutine & Pagination Bug",
        "technology": "python-fastapi",
        "lab_category": "backend",
        "difficulty": "advanced",
        "learning_concept": "async_functions",
        "mistake_category": "async_await_misuse",
        "xp": 110,
        "problem_description": (
            "An async FastAPI course-search endpoint has three bugs: it forgets to `await` an async "
            "repository call (raising a serialization error on a coroutine object), calculates pagination "
            "offset with an off-by-one bug (`page * limit` instead of `(page - 1) * limit`), and allows "
            "invalid `page < 1` values."
        ),
        "requirements": [
            "GET /courses?page=1&limit=2 awaits the async repository and returns `{ page, limit, total, items }`.",
            "Page 1 starts at index 0, page 2 starts at index `limit`, etc.",
            "Query params enforce `page >= 1` and `1 <= limit <= 50` (returning 422 otherwise).",
        ],
        "expected_behaviour": (
            "Async repository calls are awaited, 1-indexed pagination slices accurately, and invalid query "
            "parameters are rejected with 422."
        ),
        "evaluation_criteria": [
            "Async fetch is awaited.",
            "Pagination offset is `(page - 1) * limit`.",
            "Invalid `page=0` or `limit=0` returns HTTP 422.",
        ],
        "related_concepts": ["Python async/await", "Coroutines", "1-indexed Pagination", "FastAPI Query()"],
        "entry": "uvicorn:app.main:app",
        "needs_mongo": False,
        "starter_files": {
            "app/main.py": """import asyncio
from fastapi import FastAPI, Query

app = FastAPI()

COURSES = [
    {"id": "c1", "title": "Async Python"},
    {"id": "c2", "title": "FastAPI Internals"},
    {"id": "c3", "title": "MongoDB Indexing"},
    {"id": "c4", "title": "Distributed Caching"},
    {"id": "c5", "title": "Docker & Linux"},
]


async def fetch_all_courses():
    await asyncio.sleep(0.01)
    return list(COURSES)


@app.get("/courses")
async def list_courses(page: int = 1, limit: int = 2):
    # BUG 1: Missing await on async function
    all_courses = fetch_all_courses()
    # BUG 2: Off-by-one pagination offset for 1-indexed pages
    start = page * limit
    sliced = all_courses[start : start + limit]
    return {"page": page, "limit": limit, "total": len(all_courses), "items": sliced}
""",
        },
        "solution_files": {
            "app/main.py": """import asyncio
from fastapi import FastAPI, Query

app = FastAPI()

COURSES = [
    {"id": "c1", "title": "Async Python"},
    {"id": "c2", "title": "FastAPI Internals"},
    {"id": "c3", "title": "MongoDB Indexing"},
    {"id": "c4", "title": "Distributed Caching"},
    {"id": "c5", "title": "Docker & Linux"},
]


async def fetch_all_courses():
    await asyncio.sleep(0.01)
    return list(COURSES)


@app.get("/courses")
async def list_courses(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=2, ge=1, le=50),
):
    all_courses = await fetch_all_courses()
    start = (page - 1) * limit
    sliced = all_courses[start : start + limit]
    return {"page": page, "limit": limit, "total": len(all_courses), "items": sliced}
""",
        },
        "hidden_tests": {
            "test_courses.py": """from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_first_page_returns_first_two_courses():
    r = client.get("/courses?page=1&limit=2")
    assert r.status_code == 200
    body = r.json()
    assert body["total"] == 5
    assert [c["id"] for c in body["items"]] == ["c1", "c2"]


def test_second_page_returns_next_two_courses():
    r = client.get("/courses?page=2&limit=2")
    assert r.status_code == 200
    assert [c["id"] for c in r.json()["items"]] == ["c3", "c4"]


def test_invalid_pagination_returns_422():
    assert client.get("/courses?page=0&limit=2").status_code == 422
    assert client.get("/courses?page=1&limit=0").status_code == 422
""",
        },
        "progressive_hints": [
            "Look closely at what `fetch_all_courses()` returns and which slice of `COURSES` is returned when `page=1`.",
            "In `list_courses`, check how an `async def` helper must be invoked, how `start` is calculated for page 1, and how FastAPI validates query parameter bounds.",
            "Calling `fetch_all_courses()` without `await` returns a coroutine object (which cannot be subscripted). For 1-based pages, `start = (page - 1) * limit`, and `Query(default=1, ge=1)` enforces minimum values.",
            "Use `all_courses = await fetch_all_courses()`, `start = (page - 1) * limit`, and `page: int = Query(default=1, ge=1)`.",
        ],
        "source": "curated",
        "verified": True,
    },
    # =========================================================================
    # DATABASE LAB — MONGODB (Beginner, Intermediate, Advanced)
    # =========================================================================
    {
        "id": "dbg-mongo-products-filter",
        "title": "Fix the MongoDB Products Filter & Sort",
        "technology": "mongodb",
        "lab_category": "database",
        "difficulty": "beginner",
        "learning_concept": "query_filters",
        "mistake_category": "mongodb_query_filter",
        "xp": 50,
        "problem_description": (
            "The catalog team wrote a MongoDB query to list all **in-stock** (`stock > 0`) products "
            "priced at **$100 or less**, sorted by price from **lowest to highest**, returning only "
            "`name` and `price` (without `_id`). The current query returns the wrong products and wrong order."
        ),
        "requirements": [
            "Filter `products` where `stock` is strictly greater than 0 (`$gt: 0`) AND `price` is less than or equal to 100 (`$lte: 100`).",
            "Project only `name` and `price`, excluding `_id` (`_id: 0`).",
            "Sort results by `price` ascending (`1`).",
        ],
        "expected_behaviour": (
            "Returns matching in-stock affordable products with only `{ name, price }` ordered cheapest first."
        ),
        "evaluation_criteria": [
            "Uses `$gt: 0` on `stock` and `$lte: 100` on `price`.",
            "Excludes `_id` in projection.",
            "Sorts by `{ price: 1 }`.",
        ],
        "related_concepts": ["$gt vs $gte", "$lte", "Projection", "Ascending Sort (1 vs -1)"],
        "entry": "query.mongodb.js",
        "needs_mongo": True,
        "mongo_eval": {
            "kind": "read",
            "collection": "products",
            "ordered": True,
            "ignore_ids": False,
            "reference_query": 'db.products.find({ stock: { $gt: 0 }, price: { $lte: 100 } }, { name: 1, price: 1, _id: 0 }).sort({ price: 1 })',
        },
        "starter_files": {
            "query.mongodb.js": (
                "// BUG: Wrong comparison operators, includes _id, and sorts descending\n"
                "db.products.find(\n"
                "  { stock: { $gte: 0 }, price: { $lt: 100 } },\n"
                "  { name: 1, price: 1 }\n"
                ").sort({ price: -1 })\n"
            ),
        },
        "solution_files": {
            "query.mongodb.js": (
                "db.products.find(\n"
                "  { stock: { $gt: 0 }, price: { $lte: 100 } },\n"
                "  { name: 1, price: 1, _id: 0 }\n"
                ").sort({ price: 1 })\n"
            ),
        },
        "hidden_tests": {},
        "progressive_hints": [
            "Compare each condition in the query against the requirements: strictly greater than 0, less than or equal to 100, and ascending order.",
            "Check the operators on `stock` and `price`, whether `_id` is explicitly excluded in the projection, and the sign in `.sort()`.",
            "In MongoDB, `$gte: 0` includes out-of-stock items (`0`), `$lt: 100` excludes `$100` items, `_id` is returned by default unless `_id: 0` is specified, and `-1` sorts descending.",
            "Use `{ stock: { $gt: 0 }, price: { $lte: 100 } }`, add `_id: 0` to the projection, and change `.sort({ price: -1 })` to `.sort({ price: 1 })`.",
        ],
        "source": "curated",
        "verified": True,
    },
    {
        "id": "dbg-mongo-revenue-aggregation",
        "title": "Fix the MongoDB Revenue Aggregation Pipeline",
        "technology": "mongodb",
        "lab_category": "database",
        "difficulty": "intermediate",
        "learning_concept": "aggregation_pipelines",
        "mistake_category": "mongodb_aggregation_pipeline",
        "xp": 80,
        "problem_description": (
            "An analytics query on the `orders` collection is meant to calculate total revenue per "
            "order `status` for **paid** and **shipped** orders only, sorted by highest revenue first. "
            "Right now, the pipeline returns `0` for every total and includes cancelled orders."
        ),
        "requirements": [
            "Match only orders whose `status` is in `['paid', 'shipped']` BEFORE grouping.",
            "Group by `$status` and sum the `$total` field into `revenue`.",
            "Sort the grouped results by `revenue` descending (`-1`).",
        ],
        "expected_behaviour": (
            "Returns one document per matching status (`_id`, `revenue`) ordered from highest revenue to lowest."
        ),
        "evaluation_criteria": [
            "`$match` filters `status` with `$in: ['paid', 'shipped']`.",
            "`$group` uses `$status` and `{ $sum: '$total' }` (with `$` prefix on field paths).",
            "`$sort` orders by `{ revenue: -1 }`.",
        ],
        "related_concepts": ["$match stage", "$group accumulators", "Field path $ prefix", "$sort"],
        "entry": "query.mongodb.js",
        "needs_mongo": True,
        "mongo_eval": {
            "kind": "read",
            "collection": "orders",
            "ordered": True,
            "ignore_ids": False,
            "reference_query": 'db.orders.aggregate([{ $match: { status: { $in: ["paid", "shipped"] } } }, { $group: { _id: "$status", revenue: { $sum: "$total" } } }, { $sort: { revenue: -1 } }])',
        },
        "starter_files": {
            "query.mongodb.js": (
                "// BUG: Missing $match filter, missing $ prefix on field paths, wrong sort order\n"
                "db.orders.aggregate([\n"
                "  { $group: { _id: \"status\", revenue: { $sum: \"total\" } } },\n"
                "  { $sort: { revenue: 1 } }\n"
                "])\n"
            ),
        },
        "solution_files": {
            "query.mongodb.js": (
                "db.orders.aggregate([\n"
                "  { $match: { status: { $in: [\"paid\", \"shipped\"] } } },\n"
                "  { $group: { _id: \"$status\", revenue: { $sum: \"$total\" } } },\n"
                "  { $sort: { revenue: -1 } }\n"
                "])\n"
            ),
        },
        "hidden_tests": {},
        "progressive_hints": [
            "Notice why `revenue` evaluates to 0 and why statuses like `cancelled` are showing up in the output.",
            "Look at how field names are referenced inside `$group`, and check which stage is missing at the beginning of the pipeline.",
            "In MongoDB aggregation, literal strings like `\"total\"` evaluate to 0 in `$sum` — you must prefix document field references with `$` (`\"$total\"`, `\"$status\"`). Also add a `$match` stage first.",
            "Add `{ $match: { status: { $in: [\"paid\", \"shipped\"] } } }` as the first stage, use `\"$status\"` and `\"$total\"`, and sort with `{ revenue: -1 }`.",
        ],
        "source": "curated",
        "verified": True,
    },
    {
        "id": "dbg-mongo-compound-index",
        "title": "Fix the MongoDB Compound Index (ESR Rule)",
        "technology": "mongodb",
        "lab_category": "database",
        "difficulty": "advanced",
        "learning_concept": "indexing_and_optimization",
        "mistake_category": "mongodb_indexing",
        "xp": 100,
        "problem_description": (
            "The production dashboard runs `db.orders.find({ status: 'paid' }).sort({ createdAt: -1 })` "
            "thousands of times per minute, and it's doing an in-memory sort! Someone created an index, "
            "but put the fields in the wrong order and direction."
        ),
        "requirements": [
            "Create a single compound index on the `orders` collection following the Equality-Sort-Range (ESR) rule.",
            "Equality field (`status`) must come first (`1`), followed by the sort field (`createdAt: -1`).",
        ],
        "expected_behaviour": (
            "The `orders` collection has the compound index `{ status: 1, createdAt: -1 }` supporting both the filter and sort without an in-memory sort."
        ),
        "evaluation_criteria": [
            "Compound index key order is `status` first, then `createdAt`.",
            "Sort direction on `createdAt` matches `-1`.",
        ],
        "related_concepts": ["ESR Rule", "Compound Index Field Order", "Avoiding In-Memory Sorts"],
        "entry": "query.mongodb.js",
        "needs_mongo": True,
        "mongo_eval": {
            "kind": "index",
            "collection": "orders",
            "ordered": False,
            "ignore_ids": False,
            "reference_query": "db.orders.createIndex({ status: 1, createdAt: -1 })",
        },
        "starter_files": {
            "query.mongodb.js": (
                "// BUG: Field order violates ESR rule and sort direction is inverted\n"
                "db.orders.createIndex({ createdAt: 1, status: 1 })\n"
            ),
        },
        "solution_files": {
            "query.mongodb.js": "db.orders.createIndex({ status: 1, createdAt: -1 })\n",
        },
        "hidden_tests": {},
        "progressive_hints": [
            "Recall the ESR (Equality, Sort, Range) rule for MongoDB compound indexes.",
            "Which field in `find({ status: 'paid' }).sort({ createdAt: -1 })` is an equality predicate, and which is the sort field?",
            "Putting the sort field before the equality field forces MongoDB to scan far more index entries. Place `status: 1` first, then `createdAt: -1`.",
            "Update the key specification to `{ status: 1, createdAt: -1 }` inside `db.orders.createIndex(...)`.",
        ],
        "source": "curated",
        "verified": True,
    },
]

# Structured scenario, topic, versioning, introduced bugs, and bug explanations
# used by the 3-way comparison engine, mistake classifier, and learning review.
_CATALOG_ENRICHMENTS: Dict[str, Dict[str, Any]] = {
    "dbg-node-products-async": {
        "scenario": "Your e-commerce team shipped a new Express product catalog microservice backed by an async data layer, but QA reports empty responses, server crashes on 404 lookups, and wrong status codes on creation.",
        "topic": "async_await",
        "version": "1.0.0",
        "introduced_bugs": [
            {
                "id": "missing_await_repo",
                "title": "Missing await on async repository calls",
                "category": "async_await_misuse",
                "concept": "async_await",
                "severity": "high",
                "file": "server.js",
                "description": "Repository calls (findAll, findById, createProduct) return Promises that are not awaited before serializing to JSON.",
                "fix_patterns": [r"await\s+repo\.findAll\(", r"await\s+repo\.findById\(", r"await\s+repo\.createProduct\("],
                "buggy_patterns": [r"(?<!await\s)repo\.findAll\("],
                "test_keywords": ["get /api/products", "resolved", "array", "list"],
            },
            {
                "id": "missing_return_404",
                "title": "Missing return after 404 response",
                "category": "missing_response_return",
                "concept": "response_handling",
                "severity": "high",
                "file": "server.js",
                "description": "GET /api/products/:id sends 404 when not found but falls through to res.json(product), triggering ERR_HTTP_HEADERS_SENT.",
                "fix_patterns": [r"return\s+res\.status\(404\)"],
                "buggy_patterns": [],
                "test_keywords": ["404", "missing", "not found"],
            },
            {
                "id": "wrong_status_201",
                "title": "Incorrect HTTP status code on POST create",
                "category": "wrong_http_status",
                "concept": "routing_and_status_codes",
                "severity": "medium",
                "file": "server.js",
                "description": "POST /api/products returns HTTP 200 instead of HTTP 201 Created.",
                "fix_patterns": [r"res\.status\(201\)"],
                "buggy_patterns": [r"res\.status\(200\)\.json\(created\)"],
                "test_keywords": ["201", "create", "post"],
            },
        ],
        "bug_explanations": [
            "Async repository methods return Promises; omitting `await` causes Express to serialize `{}` (an unresolved Promise) and makes `!product` evaluate to `false`.",
            "Always `return res.status(404).json(...)` so execution stops instead of attempting a second `res.json()` call.",
            "REST resource creation should respond with HTTP `201 Created` rather than `200 OK`.",
        ],
    },
    "dbg-node-middleware-params": {
        "scenario": "A customer support portal's Express backend fails to parse ticket payloads and hangs whenever an async route throws an error.",
        "topic": "middleware",
        "version": "1.0.0",
        "introduced_bugs": [
            {
                "id": "params_vs_body",
                "title": "Reading request payload from req.params instead of req.body",
                "category": "req_params_vs_body",
                "concept": "request_params_and_body",
                "severity": "medium",
                "file": "server.js",
                "description": "Route handler reads POST fields from req.params instead of req.body.",
                "fix_patterns": [r"req\.body"],
                "buggy_patterns": [],
                "test_keywords": ["body", "create", "post", "400"],
            },
            {
                "id": "error_middleware_sig",
                "title": "Broken Express error-handling middleware / missing next(err)",
                "category": "middleware_error_handling",
                "concept": "middleware_error_handling",
                "severity": "high",
                "file": "server.js",
                "description": "Express error middleware requires 4 parameters (err, req, res, next) and async errors must be forwarded with next(err).",
                "fix_patterns": [r"next\s*\(\s*err", r"\(\s*err\s*,\s*req\s*,\s*res\s*,\s*next\s*\)"],
                "buggy_patterns": [],
                "test_keywords": ["error", "500", "middleware", "next"],
            },
        ],
        "bug_explanations": [
            "JSON request bodies live on `req.body` (populated by `express.json()`), while URL path segments live on `req.params`.",
            "Express only treats a middleware as an error handler when its function signature has all 4 parameters `(err, req, res, next)`.",
        ],
    },
    "dbg-node-auth-race": {
        "scenario": "During a flash sale, unauthorized users bypassed admin endpoints and concurrent checkout requests drove product stock negative.",
        "topic": "concurrency",
        "version": "1.0.0",
        "introduced_bugs": [
            {
                "id": "auth_role_check",
                "title": "Broken authentication / role authorization guard",
                "category": "auth_authorization_bug",
                "concept": "authentication_and_authorization",
                "severity": "high",
                "file": "server.js",
                "description": "Auth guard returns wrong status code or inverted role condition.",
                "fix_patterns": [r"401", r"403"],
                "buggy_patterns": [],
                "test_keywords": ["401", "403", "auth", "token", "admin", "forbidden", "unauthorized"],
            },
            {
                "id": "checkout_race_condition",
                "title": "Check-then-act race condition on inventory checkout",
                "category": "race_condition_concurrency",
                "concept": "concurrency_and_race_conditions",
                "severity": "high",
                "file": "server.js",
                "description": "Stock is checked before an await and decremented after, allowing concurrent requests to oversell.",
                "fix_patterns": [],
                "buggy_patterns": [],
                "test_keywords": ["concurrent", "stock", "race", "oversell", "409"],
            },
        ],
        "bug_explanations": [
            "Missing/invalid credentials must return `401 Unauthorized`, while authenticated users lacking required roles must receive `403 Forbidden`.",
            "Performing a stock check before an `await` and mutating after allows interleaved requests to read stale stock; reserve stock synchronously or serialize per-item updates.",
        ],
    },
    "dbg-fastapi-inventory-status": {
        "scenario": "A hardware lab inventory FastAPI service is returning HTTP 200 for missing items and newly created equipment instead of proper REST codes.",
        "topic": "rest_apis",
        "version": "1.0.0",
        "introduced_bugs": [
            {
                "id": "fastapi_missing_404",
                "title": "Returning 200 instead of raising HTTPException(404)",
                "category": "wrong_http_status",
                "concept": "routing_and_status_codes",
                "severity": "medium",
                "file": "app/main.py",
                "description": "Missing inventory item returns a dict with HTTP 200 instead of raising HTTPException(status_code=404).",
                "fix_patterns": [r"HTTPException\s*\([^)]*404"],
                "buggy_patterns": [],
                "test_keywords": ["404", "missing", "not_found"],
            },
            {
                "id": "fastapi_post_201",
                "title": "Missing status_code=201 on POST creation route",
                "category": "wrong_http_status",
                "concept": "routing_and_status_codes",
                "severity": "medium",
                "file": "app/main.py",
                "description": "POST endpoint omits status_code=201.",
                "fix_patterns": [r"status_code\s*=\s*201"],
                "buggy_patterns": [],
                "test_keywords": ["201", "create", "post"],
            },
        ],
        "bug_explanations": [
            "In FastAPI, returning a plain dictionary defaults to HTTP 200; raise `HTTPException(status_code=404, detail=...)` for missing resources.",
            "Declare `status_code=201` on `@app.post(...)` decorators for resource creation endpoints.",
        ],
    },
    "dbg-fastapi-pydantic-di": {
        "scenario": "A partner API gateway built with FastAPI accepts negative order quantities and fails to extract API keys because its dependency is invoked incorrectly.",
        "topic": "dependency_injection",
        "version": "1.0.0",
        "introduced_bugs": [
            {
                "id": "fastapi_depends_missing",
                "title": "Dependency function not wrapped in Depends()",
                "category": "dependency_injection_error",
                "concept": "dependency_injection",
                "severity": "high",
                "file": "app/main.py",
                "description": "Auth dependency is missing Depends(...) in route signature.",
                "fix_patterns": [r"Depends\s*\("],
                "buggy_patterns": [],
                "test_keywords": ["api_key", "key", "401", "auth", "header", "depends"],
            },
            {
                "id": "pydantic_field_constraints",
                "title": "Missing Pydantic validation constraints",
                "category": "pydantic_validation_error",
                "concept": "pydantic_validation",
                "severity": "medium",
                "file": "app/main.py",
                "description": "Pydantic model allows invalid/negative numeric values or empty strings.",
                "fix_patterns": [r"Field\s*\([^)]*gt\s*="],
                "buggy_patterns": [],
                "test_keywords": ["422", "valid", "invalid", "negative", "pydantic"],
            },
        ],
        "bug_explanations": [
            "FastAPI only resolves header/auth dependencies automatically when declared with `Depends(verify_api_key)`.",
            "Use Pydantic `Field(..., gt=0)` or `min_length=1` to reject invalid payloads with HTTP 422 automatically.",
        ],
    },
    "dbg-fastapi-async-pagination": {
        "scenario": "A course catalog FastAPI service crashes with unawaited coroutine errors and returns off-by-one pagination slices.",
        "topic": "async_await",
        "version": "1.0.0",
        "introduced_bugs": [
            {
                "id": "python_missing_await",
                "title": "Missing await on async data fetcher",
                "category": "async_await_misuse",
                "concept": "async_functions",
                "severity": "high",
                "file": "app/main.py",
                "description": "Async repository function is called without `await`, yielding a coroutine object instead of a list.",
                "fix_patterns": [r"await\s+"],
                "buggy_patterns": [],
                "test_keywords": ["list", "course", "async", "200", "items"],
            },
            {
                "id": "pagination_offset_bug",
                "title": "Off-by-one pagination slice calculation",
                "category": "logic_or_edge_case",
                "concept": "pagination_and_edge_cases",
                "severity": "medium",
                "file": "app/main.py",
                "description": "Page 1 skips the first page of results because offset uses `page * limit` instead of `(page - 1) * limit`.",
                "fix_patterns": [r"\(\s*page\s*-\s*1\s*\)\s*\*"],
                "buggy_patterns": [],
                "test_keywords": ["page", "pagination", "limit", "offset"],
            },
        ],
        "bug_explanations": [
            "Calling an `async def` function without `await` returns a coroutine object instead of executing it.",
            "1-indexed pagination must compute `start = (page - 1) * limit` so page 1 begins at index 0.",
        ],
    },
    "dbg-mongo-products-filter": {
        "scenario": "The storefront's 'In-Stock Budget Electronics' widget is showing out-of-stock items and sorting them from most expensive to cheapest.",
        "topic": "query_filters",
        "version": "1.0.0",
        "introduced_bugs": [
            {
                "id": "mongo_filter_operator",
                "title": "Incorrect MongoDB filter operator",
                "category": "mongodb_query_filter",
                "concept": "query_filters",
                "severity": "medium",
                "file": "query.mongodb.js",
                "description": "Uses wrong comparison operator ($gt/$lt/$lte) or missing stock > 0 filter.",
                "fix_patterns": [r"\$gt", r"\$lte"],
                "buggy_patterns": [],
                "test_keywords": ["filter", "mongodb", "products"],
            },
            {
                "id": "mongo_sort_direction",
                "title": "Inverted MongoDB sort direction",
                "category": "mongodb_projection_sort",
                "concept": "projection_and_sorting",
                "severity": "low",
                "file": "query.mongodb.js",
                "description": "Sort direction uses -1 instead of 1 (or vice versa).",
                "fix_patterns": [r"\.sort\("],
                "buggy_patterns": [],
                "test_keywords": ["sort", "order"],
            },
        ],
        "bug_explanations": [
            "Verify comparison operators (`$gt`, `$gte`, `$lt`, `$lte`) carefully — off-by-one or inverted inequalities change the matched document set.",
            "In MongoDB `.sort({ field: 1 })` sorts ascending while `-1` sorts descending.",
        ],
    },
    "dbg-mongo-revenue-aggregation": {
        "scenario": "The finance dashboard's revenue-by-status report returns 0 revenue because the aggregation pipeline is missing `$` field path prefixes and filters in the wrong stage.",
        "topic": "database_aggregation",
        "version": "1.0.0",
        "introduced_bugs": [
            {
                "id": "mongo_agg_field_prefix",
                "title": "Missing $ prefix or wrong stage in aggregation pipeline",
                "category": "mongodb_aggregation_pipeline",
                "concept": "aggregation_pipelines",
                "severity": "high",
                "file": "query.mongodb.js",
                "description": "Aggregation expressions require `$fieldName` to reference document fields, and `$match` should precede `$group`.",
                "fix_patterns": [r"\$match", r"\$group", r"\$sum"],
                "buggy_patterns": [],
                "test_keywords": ["aggregation", "mongodb", "orders"],
            },
        ],
        "bug_explanations": [
            "In MongoDB aggregation expressions, string literals without a leading `$` are treated as literal strings instead of field paths.",
            "Place `$match` before `$group` so only qualifying documents are aggregated.",
        ],
    },
    "dbg-mongo-compound-index": {
        "scenario": "Order history queries filtering by `status` and sorting by `createdAt` descending are triggering slow in-memory sorts in production.",
        "topic": "indexing",
        "version": "1.0.0",
        "introduced_bugs": [
            {
                "id": "mongo_esr_index_order",
                "title": "Compound index violates ESR (Equality, Sort, Range) order",
                "category": "mongodb_indexing",
                "concept": "indexing_and_optimization",
                "severity": "medium",
                "file": "query.mongodb.js",
                "description": "Index puts sort field createdAt before equality field status, and has wrong sort direction.",
                "fix_patterns": [r"status\s*:\s*1\s*,\s*createdAt\s*:\s*-1"],
                "buggy_patterns": [r"createdAt\s*:\s*1\s*,\s*status"],
                "test_keywords": ["index", "orders"],
            },
        ],
        "bug_explanations": [
            "Following the ESR rule (Equality, Sort, Range), place equality field `status: 1` first and sort field `createdAt: -1` second.",
        ],
    },
}

for _ch in CURATED_CHALLENGES:
    _extra = _CATALOG_ENRICHMENTS.get(_ch["id"], {})
    _ch.setdefault("scenario", _extra.get("scenario", _ch["problem_description"]))
    _ch.setdefault("topic", _extra.get("topic", _ch["learning_concept"]))
    _ch.setdefault("version", _extra.get("version", "1.0.0"))
    _ch.setdefault("introduced_bugs", _extra.get("introduced_bugs", []))
    _ch.setdefault("bug_explanations", _extra.get("bug_explanations", []))
