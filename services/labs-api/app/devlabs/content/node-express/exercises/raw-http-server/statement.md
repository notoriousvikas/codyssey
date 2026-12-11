# Build a Raw Node.js HTTP Server

Without reaching for Express, build an HTTP server using Node's built-in `http` module in `server.js`.

## Endpoints
- `GET /ping` -> `200 OK` with `{ "pong": true }`
- `POST /echo` -> reads JSON body and responds `200 OK` with `{ "received": <parsedBody> }`. If the body is invalid JSON, respond `400` with `{ "error": "Invalid JSON" }`.
- Everything else -> `404` with `{ "error": "Not Found" }`.

Listen on `process.env.PORT || 3000`.
