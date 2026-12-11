module.exports = ({ test, api, assert }) => {
  test("POST /api/auth/login returns JWT on valid credentials and 401 on wrong password", async () => {
    await api.post("/api/auth/register", { name: "Sam", email: "sam@campus.dev", password: "mypassword" });
    const bad = await api.post("/api/auth/login", { email: "sam@campus.dev", password: "wrong" });
    assert.strictEqual(bad.status, 401);
    const ok = await api.post("/api/auth/login", { email: "sam@campus.dev", password: "mypassword" });
    assert.strictEqual(ok.status, 200);
    assert.ok(ok.body.token && ok.body.token.split(".").length === 3);
  });
};
