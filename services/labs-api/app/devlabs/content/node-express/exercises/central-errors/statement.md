# Exercise 4 — Centralized Error Handling

Build a clean, centralized error-handling layer in `middleware/errorHandler.js` and wire it into `server.js`.

## Requirements
- In `middleware/errorHandler.js`:
  - Export `AppError` extending `Error` with `(message, statusCode = 500, code = "APP_ERROR")`.
  - Export `errorHandler(err, req, res, next)`:
    - If `err instanceof AppError`, return `err.statusCode` and `{ error: { code: err.code, message: err.message } }`.
    - Otherwise return `500` and `{ error: { code: "INTERNAL_ERROR", message: "Internal server error" } }` (no stack trace in response).
- In `server.js`:
  - `GET /items/:id` -> if `id === "1"`, return `{ id: "1", name: "Widget" }`, else throw `new AppError("Item not found", 404, "ITEM_NOT_FOUND")`.
  - `GET /boom/sync` -> throws a plain `new Error("db password leaked")`.
  - `GET /boom/async` -> async route that rejects with a plain `new Error("unexpected timeout")`.
