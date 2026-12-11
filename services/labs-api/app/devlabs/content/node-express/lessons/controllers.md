# Controllers and Project Structure

As an API grows, putting database queries, validation, and HTTP formatting inside route definitions becomes unmaintainable.

## Layered Architecture
- `routes/` — maps HTTP paths & methods to controller functions.
- `controllers/` — reads `req`, calls service/store logic, sends `res`.
- `models/` or `store/` — owns data shape and persistence.
- `middleware/` — cross-cutting concerns (auth, validation, logging, errors).
