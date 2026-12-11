### Solution Walkthrough
Wrapping `res.writeHead` or computing elapsed time in `res.json` ensures `X-Response-Time-Ms` is set before headers are sent. Separating `401` (unauthenticated / missing credentials) from `403` (invalid credentials) follows HTTP semantics.
