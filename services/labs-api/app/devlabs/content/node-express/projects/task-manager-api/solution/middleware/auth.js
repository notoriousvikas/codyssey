const jwt = require("jsonwebtoken");

module.exports = function authenticate(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Missing token" });
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET || "dev-secret");
    req.user = { id: p.sub, email: p.email };
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
};
