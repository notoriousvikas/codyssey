module.exports = ({ test, api, assert }) => {
  test("register, duplicate check, login, and protected /auth/me", async () => {
    const reg = await api.post("/auth/register", { email: "dev@campus.io", password: "password123", name: "Dev" });
    assert.strictEqual(reg.status, 201);
    assert.strictEqual(reg.body.email, "dev@campus.io");
    assert.strictEqual(reg.body.password, undefined, "must not return password");
    assert.strictEqual(reg.body.passwordHash, undefined, "must not return passwordHash");

    const dup = await api.post("/auth/register", { email: "dev@campus.io", password: "password123", name: "Dev" });
    assert.strictEqual(dup.status, 409);

    const bad = await api.post("/auth/login", { email: "dev@campus.io", password: "wrong" });
    assert.strictEqual(bad.status, 401);

    const login = await api.post("/auth/login", { email: "dev@campus.io", password: "password123" });
    assert.strictEqual(login.status, 200);
    assert.ok(login.body.token);

    const unauth = await api.get("/auth/me");
    assert.strictEqual(unauth.status, 401);

    const me = await api.get("/auth/me", api.auth(login.body.token));
    assert.strictEqual(me.status, 200);
    assert.strictEqual(me.body.email, "dev@campus.io");
  });
};
