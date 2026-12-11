# REST API Design

Good REST APIs are predictable:
- **Nouns for resources**: `/api/tasks`, `/api/products/:id`.
- **Verbs via HTTP methods**: `GET` (read), `POST` (create -> `201`), `PUT`/`PATCH` (update -> `200`), `DELETE` (remove -> `200` or `204`).
- **Filtering, sorting & pagination**: `?status=done&sort=-createdAt&page=1&limit=10`.
- **Consistent JSON envelopes** and accurate HTTP status codes (`400`, `401`, `403`, `404`, `409`, `422`).
