module.exports = ({ test, api, assert }) => {
  test("GET /health confirms Express server and MongoDB connection", async () => {
    const r = await api.get("/health");
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.status, "ok");
    assert.strictEqual(r.body.db, "connected");
  });
};
