# JWT Authentication & Password Hashing

Implement a complete authentication flow in `server.js`:
- `POST /auth/register` — `{ email, password, name }`. Hash password with `bcrypt`, reject duplicate emails with `409`, return `201` `{ id, email, name }` (never return the password or hash).
- `POST /auth/login` — `{ email, password }`. Verify hash, return `200` `{ token }` signed with `process.env.JWT_SECRET`, or `401` on invalid credentials.
- `GET /auth/me` — Requires `Authorization: Bearer <token>`. Returns `200` `{ id, email, name }` or `401`.
