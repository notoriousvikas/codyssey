module.exports = ({ test, api, assert }) => {
  test("GET /ping returns 200 and { pong: true }", async () => {
    const r = await api.get("/ping");
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual(r.body, { pong: true });
  });
  test("POST /echo echoes parsed JSON payload", async () => {
    const r = await api.post("/echo", { hello: "codyssey", count: 3 });
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual(r.body, { received: { hello: "codyssey", count: 3 } });
  });
  test("POST /echo returns 400 on invalid JSON", async () => {
    const r = await api.send("POST", "/echo", "{bad json", { raw: true, headers: { "Content-Type": "application/json" } });
    assert.strictEqual(r.status, 400);
  });
  test("Unknown route returns 404 JSON", async () => {
    const r = await api.get("/does-not-exist");
    assert.strictEqual(r.status, 404);
    assert.ok(r.body && r.body.error);
  });
};
