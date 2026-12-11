module.exports = ({ test, api, assert }) => {
  test("Create, filter by status, update, and delete tasks", async () => {
    await api.post("/api/auth/register", { email: "crud@campus.dev", password: "password123" });
    const tok = (await api.post("/api/auth/login", { email: "crud@campus.dev", password: "password123" })).body.token;
    const h = api.auth(tok);

    const t1 = await api.post("/api/tasks", { title: "Write tests", status: "todo" }, h);
    assert.strictEqual(t1.status, 201);
    const t2 = await api.post("/api/tasks", { title: "Ship API", status: "done" }, h);
    assert.strictEqual(t2.status, 201);

    const doneOnly = await api.get("/api/tasks?status=done", h);
    assert.strictEqual(doneOnly.status, 200);
    assert.strictEqual(doneOnly.body.length, 1);
    assert.strictEqual(doneOnly.body[0].title, "Ship API");

    const upd = await api.patch(`/api/tasks/${t1.body.id}`, { status: "in_progress" }, h);
    assert.strictEqual(upd.status, 200);
    assert.strictEqual(upd.body.status, "in_progress");

    const del = await api.delete(`/api/tasks/${t1.body.id}`, h);
    assert.strictEqual(del.status, 200);
  });
};
