const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const store = require("../store/users");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.register = async (req, res) => {
  const { name = "", email = "", password = "", role = "student" } = req.body || {};
  const norm = String(email).trim().toLowerCase();
  if (!EMAIL_RE.test(norm) || typeof password !== "string" || password.length < 6) {
    return res.status(400).json({ error: "Valid email and password (6+ chars) required" });
  }
  if (store.findByEmail(norm)) return res.status(409).json({ error: "Email already exists" });
  const passwordHash = await bcrypt.hash(password, 8);
  const user = store.createUser({ name: String(name).trim(), email: norm, passwordHash, role: role === "admin" ? "admin" : "student" });
  res.status(201).json(store.toPublic(user));
};

exports.login = async (req, res) => {
  const { email = "", password = "" } = req.body || {};
  const user = store.findByEmail(String(email).trim().toLowerCase());
  if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET || "dev-secret", { expiresIn: "2h" });
  res.json({ token, user: store.toPublic(user) });
};

exports.me = (req, res) => res.json(store.toPublic(req.user));

exports.listUsers = (req, res) => res.json(store.users.map(store.toPublic));
