module.exports = ({ test, api, assert }) => {
  test("Unauthenticated /api/tasks is rejected and login issues token", async () => {
    assert.strictEqual((await api.get("/api/tasks")).status, 401);
    const reg = await api.post("/api/auth/register", { email: "m1@campus.dev", password: "password123" });
    assert.strictEqual(reg.status, 201);
    const login = await api.post("/api/auth/login", { email: "m1@campus.dev", password: "password123" });
    assert.strictEqual(login.status, 200);
    assert.ok(login.body.token);
  });
};
