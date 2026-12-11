# Exercise 3 — Implement Custom Middleware

Build two real middlewares in an Express app:
1. **API Key Auth** (`middleware/apiKey.js`):
   - Reads `x-api-key` header and compares with `process.env.API_KEY || "campus-secret-key"`.
   - Missing key -> `401` `{ "error": "API key required" }`
   - Invalid key -> `403` `{ "error": "Invalid API key" }`
   - Valid key -> calls `next()`.
2. **Response Timing** (global middleware):
   - Measures request handling duration and sets the `X-Response-Time-Ms` header on every response.

## Routes
- `GET /public` -> `200` `{ "ok": true }` (no key needed)
- `GET /api/secret` -> protected by `requireApiKey`, returns `200` `{ "secret": "granted" }`
