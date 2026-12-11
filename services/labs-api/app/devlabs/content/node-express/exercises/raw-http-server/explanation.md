### Solution Walkthrough
Using `http.createServer`, we parse the pathname via `new URL(req.url, "http://localhost")`, stream the body on `POST`, and wrap `JSON.parse` in `try/catch` so malformed payloads never crash the server.
