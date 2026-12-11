# Exercise 1 — Build an Express Server

Create a working Express server in `server.js` with a production-style health check and JSON 404 handling.

## Expected Behaviour
- `GET /health` -> `200` JSON: `{ "status": "ok", "service": "campus-api", "uptime": <number> }`
- `GET /version` -> `200` JSON: `{ "version": "1.0.0" }`
- Any unmatched route -> `404` JSON: `{ "error": "Route not found" }`
- Server listens on `process.env.PORT || 3000`.
