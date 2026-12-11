const express = require("express");
const router = express.Router();

let nextId = 1;
const products = [];

router.get("/", (req, res) => {
  const { category } = req.query;
  const list = category ? products.filter((p) => p.category === category) : products;
  res.json(list);
});

router.post("/", (req, res) => {
  const { name, price, category = "general" } = req.body || {};
  if (typeof name !== "string" || !name.trim() || typeof price !== "number" || price < 0) {
    return res.status(400).json({ error: "Valid name and non-negative numeric price are required" });
  }
  const product = { id: String(nextId++), name: name.trim(), price, category };
  products.push(product);
  res.status(201).json(product);
});

router.get("/:id", (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: "Product not found" });
  res.json(product);
});

router.put("/:id", (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: "Product not found" });
  const { name, price, category } = req.body || {};
  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) return res.status(400).json({ error: "Invalid name" });
    product.name = name.trim();
  }
  if (price !== undefined) {
    if (typeof price !== "number" || price < 0) return res.status(400).json({ error: "Invalid price" });
    product.price = price;
  }
  if (category !== undefined) product.category = category;
  res.json(product);
});

router.delete("/:id", (req, res) => {
  const idx = products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Product not found" });
  const [removed] = products.splice(idx, 1);
  res.json({ deleted: true, id: removed.id });
});

module.exports = router;
