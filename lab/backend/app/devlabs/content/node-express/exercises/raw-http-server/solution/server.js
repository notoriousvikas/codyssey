const http = require("http");

const PORT = process.env.PORT || 3000;

function send(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  if (req.method === "GET" && pathname === "/ping") {
    return send(res, 200, { pong: true });
  }
  if (req.method === "POST" && pathname === "/echo") {
    let raw = "";
    req.on("data", (chunk) => { raw += chunk; });
    req.on("end", () => {
      try {
        const parsed = raw ? JSON.parse(raw) : {};
        send(res, 200, { received: parsed });
      } catch {
        send(res, 400, { error: "Invalid JSON" });
      }
    });
    return;
  }
  send(res, 404, { error: "Not Found" });
});

server.listen(PORT, () => console.log(`Raw HTTP server listening on ${PORT}`));
