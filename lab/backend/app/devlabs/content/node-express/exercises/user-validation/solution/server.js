const express = require("express");
const app = express();
app.use(express.json());

let seq = 1;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.post("/api/users", (req, res) => {
  const { name, email, age } = req.body || {};
  const details = [];
  if (typeof name !== "string" || name.trim().length < 2) {
    details.push({ field: "name", message: "Name must be at least 2 characters" });
  }
  if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
    details.push({ field: "email", message: "Must be a valid email address" });
  }
  if (!Number.isInteger(age) || age < 13 || age > 120) {
    details.push({ field: "age", message: "Age must be an integer between 13 and 120" });
  }
  if (details.length > 0) {
    return res.status(422).json({ error: "Validation failed", details });
  }
  res.status(201).json({ id: String(seq++), name: name.trim(), email: email.trim().toLowerCase(), age });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Listening on ${PORT}`));
