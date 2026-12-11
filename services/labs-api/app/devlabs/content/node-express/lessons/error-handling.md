# Centralized Error Handling

In Express, an error-handling middleware has **four** parameters: `(err, req, res, next)`.

Create an `AppError` class with `statusCode` and `code`. Throw or pass `AppError` instances to `next(err)` for expected operational failures (404, 400, 409). For unexpected bugs, return `500` with a safe generic message without leaking stack traces.
