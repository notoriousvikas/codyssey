# Exercise 2 — Create Product API Routes

Build a modular Express router in `routes/products.js` and mount it at `/api/products` in `server.js`.

## Endpoints
- `POST /api/products` — Body: `{ name, price, category? }`. Reject missing/invalid `name` or negative/non-number `price` with `400`. Return `201` with the created product (including `id`).
- `GET /api/products` — Return `200` with the array of products. If `?category=...` is supplied, return only matching products.
- `GET /api/products/:id` — Return `200` with the product, or `404` if not found.
- `PUT /api/products/:id` — Update fields (`name`, `price`, `category`), return `200` with updated product, or `404` if not found.
- `DELETE /api/products/:id` — Delete the product and return `200` with `{ deleted: true, id }`, or `404` if not found.
