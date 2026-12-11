# Dependency Injection & Timing Middleware

Build `require_api_key` using FastAPI's `Depends` and an HTTP timing middleware in `app/main.py`.

- Missing `X-API-Key` -> `401`
- Wrong `X-API-Key` -> `403`
- Every response includes `X-Process-Time-Ms`
- `GET /public` -> `{ "ok": true }`
- `GET /private` -> protected, returns `{ "access": "granted" }`