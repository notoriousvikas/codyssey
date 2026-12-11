"use strict";
/**
 * Codyssey trusted test runner.
 *
 * Runs in its OWN process, separate from the student's server. It only talks to the student's
 * application over HTTP (and, for persistence checks, to the per-run practice database), so
 * student code can never read test sources or forge test results.
 *
 * usage: node testrunner.js --base http://127.0.0.1:PORT --tests DIR --out FILE [--mongo URI --db NAME]
 */
const fs = require("fs");
const path = require("path");
const assert = require("assert");

function arg(name, dflt) {
  const i = process.argv.indexOf("--" + name);
  return i > -1 ? process.argv[i + 1] : dflt;
}

const BASE = arg("base");
const TESTS_DIR = arg("tests");
const OUT = arg("out");
const MONGO_URI = arg("mongo", "");
const DB_NAME = arg("db", "cy_test");
const filter = arg("only", "");
const TEST_TIMEOUT_MS = Number(arg("timeout", "8000"));
const JWT_SECRET = process.env.JWT_SECRET || "";

let jwt = null;
try { jwt = require("jsonwebtoken"); } catch (_) { /* optional */ }

async function http(method, p, body, opts = {}) {
  const headers = Object.assign({}, opts.headers || {});
  let payload;
  if (body !== undefined && body !== null) {
    if (typeof body === "string" && opts.raw) { payload = body; }
    else { payload = JSON.stringify(body); if (!headers["Content-Type"] && !headers["content-type"]) headers["Content-Type"] = "application/json"; }
  }
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), opts.timeout || 5000);
  try {
    const res = await fetch(BASE + p, { method, headers, body: payload, signal: ctl.signal, redirect: "manual" });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) { /* not json */ }
    const hdrs = {};
    res.headers.forEach((v, k) => { hdrs[k.toLowerCase()] = v; });
    return { status: res.status, headers: hdrs, text, body: json };
  } catch (e) {
    throw new assert.AssertionError({ message: `Request ${method} ${p} failed: ${e.name === "AbortError" ? "timed out after 5s" : e.message}` });
  } finally { clearTimeout(timer); }
}

const api = {
  get: (p, o) => http("GET", p, undefined, o),
  delete: (p, o) => http("DELETE", p, undefined, o),
  post: (p, b, o) => http("POST", p, b === undefined ? {} : b, o),
  put: (p, b, o) => http("PUT", p, b === undefined ? {} : b, o),
  patch: (p, b, o) => http("PATCH", p, b === undefined ? {} : b, o),
  send: (m, p, b, o) => http(m, p, b, o),
  auth: (token) => ({ headers: { Authorization: "Bearer " + token } }),
};

let _client = null;
async function mongoDb() {
  if (!MONGO_URI) throw new assert.AssertionError({ message: "This check needs MongoDB but the lab MongoDB is not configured on the sandbox." });
  if (!_client) {
    const { MongoClient } = require("mongodb");
    _client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 3000 });
    await _client.connect();
  }
  return _client.db(DB_NAME);
}
async function resetDb() {
  if (!MONGO_URI) return;
  const db = await mongoDb();
  const cols = await db.listCollections().toArray();
  for (const c of cols) await db.collection(c.name).deleteMany({});
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function withTimeout(p, ms) {
  let t;
  return Promise.race([
    p,
    new Promise((_, rej) => { t = setTimeout(() => rej(new assert.AssertionError({ message: `Test timed out after ${ms} ms` })), ms); }),
  ]).finally(() => clearTimeout(t));
}

(async () => {
  const started = Date.now();
  const results = [];
  const files = fs.readdirSync(TESTS_DIR).filter((f) => f.endsWith(".js")).sort();
  for (const f of files) {
    if (filter && !filter.split(",").includes(f.replace(/\.js$/, ""))) continue;
    const registered = [];
    const ctx = {
      test: (name, fn, opts = {}) => registered.push({ name, fn, opts }),
      api, assert, sleep, jwt, db: mongoDb, resetDb,
      env: { JWT_SECRET, MONGO_URI, DB_NAME },
      signToken: (payload, secret, opts) => jwt.sign(payload, secret || JWT_SECRET, opts),
    };
    try {
      require(path.resolve(TESTS_DIR, f))(ctx);
    } catch (e) {
      results.push({ file: f.replace(/\.js$/, ""), name: "load " + f, passed: false, message: "Test file failed to load: " + e.message });
      continue;
    }
    for (const t of registered) {
      const t0 = Date.now();
      let passed = true, message = "", expected, actual;
      try {
        if (t.opts.fresh !== false) await resetDb();
        await withTimeout(Promise.resolve(t.fn()), TEST_TIMEOUT_MS);
      } catch (e) {
        passed = false;
        message = (e && e.message) || String(e);
        if (e && e.name === "AssertionError" && "expected" in e) {
          try { expected = JSON.stringify(e.expected); actual = JSON.stringify(e.actual); } catch (_) { /* ignore */ }
        }
        message = message.split("\n")[0].slice(0, 500);
      }
      results.push({ file: f.replace(/\.js$/, ""), name: t.name, passed, message, expected, actual, duration_ms: Date.now() - t0 });
    }
  }
  if (_client) {
    try { await _client.db(DB_NAME).dropDatabase(); } catch (_) { /* ignore */ }
    try { await _client.close(); } catch (_) { /* ignore */ }
  }
  fs.writeFileSync(OUT, JSON.stringify({ tests: results, duration_ms: Date.now() - started }));
  process.exit(0);
})().catch((e) => {
  try { fs.writeFileSync(OUT, JSON.stringify({ tests: [], fatal: String(e && e.stack || e) })); } catch (_) { /* ignore */ }
  process.exit(1);
});
