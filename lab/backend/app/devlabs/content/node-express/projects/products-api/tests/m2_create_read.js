module.exports = ({ test, api, assert, db }) => {
  test("POST /api/products persists to MongoDB and GET lists/filters", async () => {
    const p1 = await api.post("/api/products", { name: "Laptop Stand", price: 45, category: "desk", stock: 12 });
    assert.strictEqual(p1.status, 201);
    const id = p1.body._id || p1.body.id;
    assert.ok(id);

    await api.post("/api/products", { name: "Studio Mic", price: 150, category: "audio", stock: 5 });

    const count = await (await db()).collection("products").countDocuments({});
    assert.strictEqual(count, 2, "Products must be stored in MongoDB");

    const filtered = await api.get("/api/products?category=audio");
    assert.strictEqual(filtered.status, 200);
    assert.strictEqual(filtered.body.length, 1);
    assert.strictEqual(filtered.body[0].name, "Studio Mic");

    const one = await api.get(`/api/products/${id}`);
    assert.strictEqual(one.status, 200);
    assert.strictEqual(one.body.name, "Laptop Stand");
  });
};
