const express = require("express");
const app = express();
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "campus-api", uptime: process.uptime() });
});

app.get("/version", (req, res) => {
  res.json({ version: "1.0.0" });
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Express server running on ${PORT}`));
