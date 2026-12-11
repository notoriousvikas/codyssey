module.exports = ({ test, api, assert }) => {
  test("GET /items/1 succeeds", async () => {
    const r = await api.get("/items/1");
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.name, "Widget");
  });
  test("GET /items/999 returns structured 404 AppError", async () => {
    const r = await api.get("/items/999");
    assert.strictEqual(r.status, 404);
    assert.strictEqual(r.body.error.code, "ITEM_NOT_FOUND");
  });
  test("GET /boom/sync returns safe 500 without leaking internal message", async () => {
    const r = await api.get("/boom/sync");
    assert.strictEqual(r.status, 500);
    assert.strictEqual(r.body.error.code, "INTERNAL_ERROR");
    assert.ok(!r.text.includes("password"), "must not leak internal error details");
  });
  test("GET /boom/async returns safe 500", async () => {
    const r = await api.get("/boom/async");
    assert.strictEqual(r.status, 500);
    assert.strictEqual(r.body.error.code, "INTERNAL_ERROR");
  });
};
