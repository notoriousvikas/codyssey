# HTTP and the Request–Response Lifecycle

Before using Express, it pays to build a server with Node's built-in `http` module.

```js
const http = require("http");
const server = http.createServer((req, res) => {
  // req is a Readable stream; res is a Writable stream
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: true }));
});
server.listen(process.env.PORT || 3000);
```

Notice what you have to do manually without a framework: parse `req.url`, match `req.method`, buffer `data`/`end` chunks to read JSON bodies, and set `Content-Type` headers on every response.
