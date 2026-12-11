module.exports = ({ test, api, assert }) => {
  test("wordFrequency counts lowercase words and ignores punctuation", async () => {
    const r = await api.post("/call/wordFrequency", { args: ["Hello, world! Hello Node.js; node"] });
    assert.deepStrictEqual(r.body.result, { hello: 2, world: 1, node: 2, js: 1 });
  });
  test("wordFrequency returns empty object for empty input", async () => {
    const r = await api.post("/call/wordFrequency", { args: ["   "] });
    assert.deepStrictEqual(r.body.result, {});
  });
  test("topWords sorts by count desc then word asc", async () => {
    const r = await api.post("/call/topWords", { args: ["beta alpha beta gamma alpha delta", 2] });
    assert.deepStrictEqual(r.body.result, [{ word: "alpha", count: 2 }, { word: "beta", count: 2 }]);
  });
  test("parseLogLine parses valid log lines", async () => {
    const r = await api.post("/call/parseLogLine", { args: ["[ERROR] payments: Card declined"] });
    assert.deepStrictEqual(r.body.result, { level: "ERROR", service: "payments", message: "Card declined" });
  });
  test("parseLogLine returns null for malformed lines", async () => {
    const r = await api.post("/call/parseLogLine", { args: ["random text without level"] });
    assert.strictEqual(r.body.result, null);
  });
};
