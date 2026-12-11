### Solution Walkthrough
Register `express.json()`, define `/health` using `process.uptime()`, add `/version`, and finish with a catch-all `app.use((req, res) => res.status(404).json({ error: "Route not found" }))`.
