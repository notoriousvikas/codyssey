module.exports = ({ test, api, assert }) => {
  test("Invalid payloads return 400 or 422 with JSON error", async () => {
    const r = await api.post("/api/products", { name: "", price: -5 });
    assert.ok(r.status === 400 || r.status === 422, `Expected 400 or 422, got ${r.status}`);
    assert.ok(r.body && r.body.error);
  });
  test("Malformed ObjectId returns 404 cleanly without 500 crash", async () => {
    const r = await api.get("/api/products/invalid-id-123");
    assert.strictEqual(r.status, 404);
  });
};
