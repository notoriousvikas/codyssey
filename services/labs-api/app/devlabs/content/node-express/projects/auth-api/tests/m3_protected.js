module.exports = ({ test, api, assert }) => {
  test("GET /api/auth/me requires Bearer token and /api/admin/users enforces admin role", async () => {
    await api.post("/api/auth/register", { name: "Student", email: "stu@campus.dev", password: "password123", role: "student" });
    await api.post("/api/auth/register", { name: "Admin", email: "adm@campus.dev", password: "password123", role: "admin" });

    const sTok = (await api.post("/api/auth/login", { email: "stu@campus.dev", password: "password123" })).body.token;
    const aTok = (await api.post("/api/auth/login", { email: "adm@campus.dev", password: "password123" })).body.token;

    assert.strictEqual((await api.get("/api/auth/me")).status, 401);
    const me = await api.get("/api/auth/me", api.auth(sTok));
    assert.strictEqual(me.status, 200);
    assert.strictEqual(me.body.email, "stu@campus.dev");

    const forbidden = await api.get("/api/admin/users", api.auth(sTok));
    assert.strictEqual(forbidden.status, 403);

    const adminList = await api.get("/api/admin/users", api.auth(aTok));
    assert.strictEqual(adminList.status, 200);
    assert.ok(Array.isArray(adminList.body) && adminList.body.length >= 2);
    assert.ok(adminList.body.every((u) => !u.passwordHash && !u.password));
  });
};
