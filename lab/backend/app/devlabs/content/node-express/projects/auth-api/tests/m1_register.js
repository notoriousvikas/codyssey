module.exports = ({ test, api, assert }) => {
  test("POST /api/auth/register creates user without exposing password", async () => {
    const r = await api.post("/api/auth/register", { name: "Ada", email: "Ada@Campus.Dev", password: "secret123" });
    assert.strictEqual(r.status, 201);
    assert.strictEqual(r.body.email, "ada@campus.dev");
    assert.strictEqual(r.body.password, undefined);
    assert.strictEqual(r.body.passwordHash, undefined);
  });
  test("Duplicate registration returns 409 and weak password returns 400", async () => {
    await api.post("/api/auth/register", { name: "Dup", email: "dup@campus.dev", password: "secret123" });
    const dup = await api.post("/api/auth/register", { name: "Dup", email: "dup@campus.dev", password: "secret123" });
    assert.strictEqual(dup.status, 409);
    const weak = await api.post("/api/auth/register", { name: "Weak", email: "weak@campus.dev", password: "123" });
    assert.ok(weak.status === 400 || weak.status === 422);
  });
};
