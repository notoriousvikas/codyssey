const http = require("http");

const PORT = process.env.PORT || 3000;

// Create the HTTP server and implement GET /ping, POST /echo, and 404 JSON handling.
const server = http.createServer((req, res) => {
  res.writeHead(501, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not implemented" }));
});

server.listen(PORT, () => console.log(`Raw HTTP server listening on ${PORT}`));
