module.exports = ({ test, api, assert }) => {
  test("POST /api/users accepts valid payload and normalizes fields", async () => {
    const r = await api.post("/api/users", { name: "  Maya Patel  ", email: "MAYA@Campus.DEV", age: 22 });
    assert.strictEqual(r.status, 201);
    assert.strictEqual(r.body.name, "Maya Patel");
    assert.strictEqual(r.body.email, "maya@campus.dev");
    assert.strictEqual(r.body.age, 22);
  });
  test("POST /api/users returns 422 with all failing fields", async () => {
    const r = await api.post("/api/users", { name: "A", email: "not-an-email", age: 9 });
    assert.strictEqual(r.status, 422);
    const fields = r.body.details.map((d) => d.field).sort();
    assert.deepStrictEqual(fields, ["age", "email", "name"]);
  });
  test("POST /api/users rejects non-integer age", async () => {
    const r = await api.post("/api/users", { name: "Liam", email: "liam@test.dev", age: 21.5 });
    assert.strictEqual(r.status, 422);
  });
};
