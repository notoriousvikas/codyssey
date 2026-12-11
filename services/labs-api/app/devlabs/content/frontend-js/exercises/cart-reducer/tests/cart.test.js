module.exports = ({ test, api, assert }) => {
  test("ADD merges duplicates and SET_QTY updates or removes", async () => {
    let s = { items: [] };
    s = (await api.post("/call/cartReducer", { args: [s, { type: "ADD", item: { id: "a", name: "Book", price: 20 } }] })).body.result;
    s = (await api.post("/call/cartReducer", { args: [s, { type: "ADD", item: { id: "a", name: "Book", price: 20, qty: 2 } }] })).body.result;
    assert.strictEqual(s.items.length, 1);
    assert.strictEqual(s.items[0].qty, 3);
    const total = (await api.post("/call/cartTotal", { args: [s] })).body.result;
    assert.strictEqual(total, 60);
    s = (await api.post("/call/cartReducer", { args: [s, { type: "SET_QTY", id: "a", qty: 0 }] })).body.result;
    assert.strictEqual(s.items.length, 0);
  });
};
