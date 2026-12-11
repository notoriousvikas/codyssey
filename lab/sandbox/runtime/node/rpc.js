"use strict";
// Exposes the exported functions of a student's module over HTTP so hidden tests can call them.
// usage: node rpc.js ./solution.js     (PORT from env)
const http = require("http");
const path = require("path");

const target = path.resolve(process.argv[2] || "./solution.js");
let mod;
try { mod = require(target); } catch (e) {
  console.error("Could not load " + path.basename(target) + ": " + (e && e.stack || e));
  process.exit(2);
}

const server = http.createServer((req, res) => {
  const send = (code, obj) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };
  if (req.method === "GET") return send(200, { exports: Object.keys(mod).map((k) => ({ name: k, type: typeof mod[k] })) });
  let data = "";
  req.on("data", (c) => { data += c; });
  req.on("end", async () => {
    const m = /^\/call\/([\w$]+)$/.exec(req.url);
    if (!m) return send(404, { error: "no such route" });
    const fn = mod[m[1]];
    if (typeof fn !== "function") return send(200, { missing: true, error: `${m[1]} is not exported as a function from ${path.basename(target)}` });
    let args = [];
    try { args = (JSON.parse(data || "{}").args) || []; } catch (_) { /* ignore */ }
    try {
      const out = await fn(...args);
      send(200, { result: out === undefined ? null : out });
    } catch (e) { send(200, { error: String(e && e.message || e), type: e && e.name }); }
  });
});
server.listen(Number(process.env.PORT), "127.0.0.1");
