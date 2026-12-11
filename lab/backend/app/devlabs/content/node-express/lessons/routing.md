# Routing in Express

Routes map an HTTP method + URL pattern to a handler function:
- `req.params` holds path parameters (`/api/products/:id`).
- `req.query` holds query string values (`/api/products?category=books`).
- `req.body` holds parsed JSON payloads (requires `express.json()`).

Use `express.Router()` to group related routes into dedicated files under `routes/`.
