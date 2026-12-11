module.exports = ({ test, api, assert, db }) => {
  test("POST /api/notes persists document to MongoDB", async () => {
    const r = await api.post("/api/notes", { title: "MongoDB Lab", body: "Real persistence!" });
    assert.strictEqual(r.status, 201);
    const col = (await db()).collection("notes");
    const count = await col.countDocuments({ title: "MongoDB Lab" });
    assert.strictEqual(count, 1, "Note must be persisted in MongoDB 'notes' collection");
  });
  test("GET /api/notes returns persisted notes and DELETE removes them", async () => {
    const created = await api.post("/api/notes", { title: "Temp", body: "delete me" });
    const id = created.body._id || created.body.id;
    const list = await api.get("/api/notes");
    assert.strictEqual(list.status, 200);
    assert.strictEqual(list.body.length, 1);

    const del = await api.delete(`/api/notes/${id}`);
    assert.strictEqual(del.status, 200);
    const after = await api.get("/api/notes");
    assert.strictEqual(after.body.length, 0);
  });
  test("DELETE /api/notes/not-an-id returns 404 cleanly", async () => {
    const r = await api.delete("/api/notes/not-an-object-id");
    assert.strictEqual(r.status, 404);
  });
};
