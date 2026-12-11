const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
app.use(express.json());

let seq = 1;
const users = [];
const secret = () => process.env.JWT_SECRET || "dev-secret";

app.post("/auth/register", async (req, res) => {
  const { email, password, name = "" } = req.body || {};
  if (!email || !password || password.length < 6) {
    return res.status(400).json({ error: "Valid email and password (6+ chars) required" });
  }
  const norm = email.trim().toLowerCase();
  if (users.some((u) => u.email === norm)) {
    return res.status(409).json({ error: "Email already registered" });
  }
  const passwordHash = await bcrypt.hash(password, 8);
  const user = { id: String(seq++), email: norm, name: name.trim(), passwordHash };
  users.push(user);
  res.status(201).json({ id: user.id, email: user.email, name: user.name });
});

app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = users.find((u) => u.email === String(email || "").trim().toLowerCase());
  if (!user || !(await bcrypt.compare(String(password || ""), user.passwordHash))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ sub: user.id, email: user.email }, secret(), { expiresIn: "1h" });
  res.json({ token });
});

app.get("/auth/me", (req, res) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Missing token" });
  try {
    const payload = jwt.verify(token, secret());
    const user = users.find((u) => u.id === payload.sub);
    if (!user) return res.status(401).json({ error: "User not found" });
    res.json({ id: user.id, email: user.email, name: user.name });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Auth server on ${PORT}`));
