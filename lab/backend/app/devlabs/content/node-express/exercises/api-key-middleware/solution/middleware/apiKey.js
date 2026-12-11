module.exports = function requireApiKey(req, res, next) {
  const expected = process.env.API_KEY || "campus-secret-key";
  const provided = req.headers["x-api-key"];
  if (!provided) return res.status(401).json({ error: "API key required" });
  if (provided !== expected) return res.status(403).json({ error: "Invalid API key" });
  next();
};
