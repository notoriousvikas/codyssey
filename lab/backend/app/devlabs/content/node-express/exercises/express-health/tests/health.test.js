module.exports = ({ test, api, assert }) => {
  test("GET /health returns status ok, service name and numeric uptime", async () => {
    const r = await api.get("/health");
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.status, "ok");
    assert.strictEqual(r.body.service, "campus-api");
    assert.strictEqual(typeof r.body.uptime, "number");
  });
  test("GET /version returns version 1.0.0", async () => {
    const r = await api.get("/version");
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.version, "1.0.0");
  });
  test("Unmatched routes return 404 JSON", async () => {
    const r = await api.get("/unknown/path");
    assert.strictEqual(r.status, 404);
    assert.strictEqual(r.body.error, "Route not found");
  });
};
