# Middleware

Middleware functions have the signature `(req, res, next)` and run in the order they are registered with `app.use(...)` or per-route.

```js
function requireApiKey(req, res, next) {
  if (req.headers["x-api-key"] !== process.env.API_KEY) {
    return res.status(401).json({ error: "Invalid API key" });
  }
  next();
}
```

Every middleware must either **end the response** (`res.json(...)`) or **call `next()`** (or `next(err)` to jump to error middleware).
