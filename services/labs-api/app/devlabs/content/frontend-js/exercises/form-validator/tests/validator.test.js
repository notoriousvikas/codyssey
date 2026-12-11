module.exports = ({ test, api, assert }) => {
  test("valid signup passes with no errors", async () => {
    const r = (await api.post("/call/validateSignup", { args: [{ username: "dev_01", email: "a@b.io", password: "password9", confirmPassword: "password9" }] })).body.result;
    assert.strictEqual(r.valid, true);
    assert.deepStrictEqual(r.errors, {});
  });
  test("invalid fields are all reported", async () => {
    const r = (await api.post("/call/validateSignup", { args: [{ username: "a", email: "bad", password: "short", confirmPassword: "diff" }] })).body.result;
    assert.strictEqual(r.valid, false);
    assert.ok(r.errors.username && r.errors.email && r.errors.password && r.errors.confirmPassword);
  });
};
