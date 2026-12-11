const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const router = express.Router();

let seq = 1;
const users = [];

router.post("/register", async (req, res) => {
  const { email = "", password = "" } = req.body || {};
  const norm = String(email).trim().toLowerCase();
  if (!norm.includes("@") || password.length < 6) return res.status(400).json({ error: "Invalid input" });
  if (users.some((u) => u.email === norm)) return res.status(409).json({ error: "Exists" });
  const user = { id: String(seq++), email: norm, passwordHash: await bcrypt.hash(password, 8) };
  users.push(user);
  res.status(201).json({ id: user.id, email: user.email });
});

router.post("/login", async (req, res) => {
  const { email = "", password = "" } = req.body || {};
  const user = users.find((u) => u.email === String(email).trim().toLowerCase());
  if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ sub: user.id, email: user.email }, process.env.JWT_SECRET || "dev-secret", { expiresIn: "2h" });
  res.json({ token });
});

module.exports = router;
