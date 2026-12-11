module.exports = ({ test, api, assert }) => {
  test("POST /api/products creates product and GET lists it", async () => {
    const c1 = await api.post("/api/products", { name: "Mechanical Keyboard", price: 120, category: "peripherals" });
    assert.strictEqual(c1.status, 201);
    assert.ok(c1.body.id);
    assert.strictEqual(c1.body.name, "Mechanical Keyboard");

    await api.post("/api/products", { name: "USB-C Cable", price: 15, category: "cables" });

    const all = await api.get("/api/products");
    assert.strictEqual(all.status, 200);
    assert.ok(all.body.length >= 2);

    const filtered = await api.get("/api/products?category=cables");
    assert.strictEqual(filtered.status, 200);
    assert.strictEqual(filtered.body.length, 1);
    assert.strictEqual(filtered.body[0].name, "USB-C Cable");
  });

  test("POST /api/products rejects invalid payload with 400", async () => {
    const r = await api.post("/api/products", { name: "", price: -10 });
    assert.strictEqual(r.status, 400);
  });

  test("GET, PUT, DELETE /api/products/:id work end to end", async () => {
    const created = await api.post("/api/products", { name: "Monitor", price: 300 });
    const id = created.body.id;

    const fetched = await api.get(`/api/products/${id}`);
    assert.strictEqual(fetched.status, 200);
    assert.strictEqual(fetched.body.price, 300);

    const updated = await api.put(`/api/products/${id}`, { price: 275 });
    assert.strictEqual(updated.status, 200);
    assert.strictEqual(updated.body.price, 275);

    const del = await api.delete(`/api/products/${id}`);
    assert.strictEqual(del.status, 200);
    assert.strictEqual(del.body.deleted, true);

    const after = await api.get(`/api/products/${id}`);
    assert.strictEqual(after.status, 404);
  });
};
