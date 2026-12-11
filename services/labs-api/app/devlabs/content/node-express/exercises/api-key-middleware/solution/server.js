const express = require("express");
const requireApiKey = require("./middleware/apiKey");

const app = express();
app.use(express.json());

app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  const origJson = res.json.bind(res);
  res.json = (body) => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    if (!res.headersSent) res.setHeader("X-Response-Time-Ms", ms.toFixed(2));
    return origJson(body);
  };
  next();
});

app.get("/public", (req, res) => res.json({ ok: true }));
app.get("/api/secret", requireApiKey, (req, res) => res.json({ secret: "granted" }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Listening on ${PORT}`));
