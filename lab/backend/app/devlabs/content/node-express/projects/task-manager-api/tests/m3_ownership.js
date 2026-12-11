module.exports = ({ test, api, assert }) => {
  test("Users cannot see, update, or delete another user's tasks", async () => {
    await api.post("/api/auth/register", { email: "alice@campus.dev", password: "password123" });
    await api.post("/api/auth/register", { email: "bob@campus.dev", password: "password123" });
    const aTok = (await api.post("/api/auth/login", { email: "alice@campus.dev", password: "password123" })).body.token;
    const bTok = (await api.post("/api/auth/login", { email: "bob@campus.dev", password: "password123" })).body.token;

    const aTask = await api.post("/api/tasks", { title: "Alice private task" }, api.auth(aTok));
    const id = aTask.body.id;

    const bobList = await api.get("/api/tasks", api.auth(bTok));
    assert.strictEqual(bobList.status, 200);
    assert.ok(!bobList.body.some((t) => t.id === id), "Bob must not see Alice's task");

    const bobPatch = await api.patch(`/api/tasks/${id}`, { status: "done" }, api.auth(bTok));
    assert.ok(bobPatch.status === 403 || bobPatch.status === 404, `Expected 403/404, got ${bobPatch.status}`);

    const bobDel = await api.delete(`/api/tasks/${id}`, api.auth(bTok));
    assert.ok(bobDel.status === 403 || bobDel.status === 404, `Expected 403/404, got ${bobDel.status}`);
  });
};
