module.exports = ({ test, api, assert }) => {
  test("GET /public works without API key and includes X-Response-Time-Ms", async () => {
    const r = await api.get("/public");
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.ok, true);
    assert.ok(r.headers["x-response-time-ms"] !== undefined, "X-Response-Time-Ms header missing");
  });
  test("GET /api/secret returns 401 when API key is missing", async () => {
    const r = await api.get("/api/secret");
    assert.strictEqual(r.status, 401);
  });
  test("GET /api/secret returns 403 when API key is wrong", async () => {
    const r = await api.get("/api/secret", { headers: { "x-api-key": "wrong-key" } });
    assert.strictEqual(r.status, 403);
  });
  test("GET /api/secret returns 200 with valid API key", async () => {
    const r = await api.get("/api/secret", { headers: { "x-api-key": "campus-secret-key" } });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.secret, "granted");
  });
};
