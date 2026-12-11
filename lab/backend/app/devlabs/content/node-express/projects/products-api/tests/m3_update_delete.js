module.exports = ({ test, api, assert }) => {
  test("PUT and DELETE /api/products/:id update and remove records", async () => {
    const created = await api.post("/api/products", { name: "Webcam", price: 80, stock: 10 });
    const id = created.body._id || created.body.id;

    const upd = await api.put(`/api/products/${id}`, { price: 70, stock: 8 });
    assert.strictEqual(upd.status, 200);
    assert.strictEqual(upd.body.price, 70);
    assert.strictEqual(upd.body.stock, 8);

    const del = await api.delete(`/api/products/${id}`);
    assert.strictEqual(del.status, 200);

    const missing = await api.get(`/api/products/${id}`);
    assert.strictEqual(missing.status, 404);
  });
};
