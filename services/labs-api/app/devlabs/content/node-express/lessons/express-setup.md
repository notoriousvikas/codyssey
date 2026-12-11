# Express Application Setup

Express wraps Node's `http` module with routing, middleware, and ergonomic helpers (`res.status(201).json(...)`).

## Essential Startup Pattern
- Parse JSON bodies with `app.use(express.json())`.
- Expose a `/health` endpoint for load balancers and readiness probes.
- Register a catch-all 404 JSON handler after your routes so clients never receive HTML error pages.
- Always bind to `process.env.PORT` so the deployment environment controls the port.
