# Introduction to Backend Development

A backend is the part of a software system that runs on servers you control. Its job is to **enforce business rules, protect sensitive data, talk to databases and external APIs, and expose a predictable contract** to clients (web apps, mobile apps, CLIs, other services).

## The Client–Server Lifecycle
1. A client sends an **HTTP request** (`METHOD /path HTTP/1.1`, headers, optional body).
2. Your server parses the request, authenticates the caller, validates input, runs domain logic, and reads/writes persistent state.
3. Your server returns an **HTTP response** (status code like `200`, `201`, `400`, `401`, `404`, `500`, headers, and usually a JSON body).

## Statelessness & Persistence
Never rely on global variables in memory for production data — servers restart and scale horizontally. Keep request handlers stateless and store durable state in a database (MongoDB, PostgreSQL, Redis).
