"""Database Lab: executes real MongoDB queries against a per-student practice dataset.

Safety model
  * Queries are PARSED (never eval'ed) from mongosh-style text into (collection, method, args, chain).
  * Only whitelisted methods/operators run; $where/$function/$accumulator/$out/$merge are refused.
  * Student collections are namespaced per user inside a dedicated practice database
    (LAB_MONGODB_URI / LAB_DB_NAME), never the application database.
  * maxTimeMS, result caps and collection-count caps are enforced.
"""
from __future__ import annotations

import hashlib
import json
import re
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from bson import ObjectId, json_util
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import PyMongoError

from app.core.config import settings
from app.core.exceptions import AppException

MAX_DOCS = 200
MAX_TIME_MS = 3000
BASE_COLLECTIONS = ["users", "products", "orders", "courses"]
MAX_EXTRA_COLLECTIONS = 8
FORBIDDEN_OPS = {"$where", "$function", "$accumulator", "$out", "$merge", "$currentOp", "$listSessions", "$collStats"}


class QueryError(AppException):
    def __init__(self, detail: str, status_code: int = 400):
        super().__init__(status_code, detail, "QUERY_ERROR")


# --------------------------------------------------------------------------- parser
class _P:
    def __init__(self, s: str):
        self.s, self.i = s, 0

    def ws(self) -> None:
        while self.i < len(self.s):
            if self.s[self.i].isspace():
                self.i += 1
            elif self.s.startswith("//", self.i):
                while self.i < len(self.s) and self.s[self.i] != "\n":
                    self.i += 1
            elif self.s.startswith("/*", self.i):
                j = self.s.find("*/", self.i + 2)
                self.i = len(self.s) if j < 0 else j + 2
            else:
                break

    def peek(self) -> str:
        self.ws()
        return self.s[self.i] if self.i < len(self.s) else ""

    def eat(self, ch: str) -> None:
        self.ws()
        if not self.s.startswith(ch, self.i):
            raise QueryError(f"Syntax error at position {self.i}: expected '{ch}' near “{self.s[self.i:self.i + 20]}”")
        self.i += len(ch)

    def ident(self) -> str:
        self.ws()
        m = re.compile(r"[A-Za-z_$][\w$]*").match(self.s, self.i)
        if not m:
            raise QueryError(f"Syntax error at position {self.i}: expected a name near “{self.s[self.i:self.i + 20]}”")
        self.i = m.end()
        return m.group(0)

    def value(self) -> Any:
        c = self.peek()
        if c == "{":
            return self.obj()
        if c == "[":
            return self.arr()
        if c in "\"'":
            return self.string()
        if c == "/":
            return self.regex()
        if c == "-" or c.isdigit() or c == ".":
            return self.number()
        name = self.ident()
        if name == "true":
            return True
        if name == "false":
            return False
        if name in ("null", "undefined"):
            return None
        if name == "new":
            name = self.ident()
        if name in ("ObjectId", "ISODate", "Date", "NumberLong", "NumberInt", "Int32", "Long", "Double", "NumberDecimal"):
            self.eat("(")
            arg = None if self.peek() == ")" else self.value()
            self.eat(")")
            if name == "ObjectId":
                try:
                    return ObjectId(arg) if arg else ObjectId()
                except Exception:
                    raise QueryError("ObjectId() needs a 24-character hex string")
            if name in ("ISODate", "Date"):
                if arg is None:
                    return datetime.now(timezone.utc)
                if isinstance(arg, (int, float)):
                    return datetime.fromtimestamp(arg / 1000, tz=timezone.utc)
                try:
                    return datetime.fromisoformat(str(arg).replace("Z", "+00:00")).astimezone(timezone.utc) if "T" in str(arg) or "-" in str(arg) else datetime.now(timezone.utc)
                except ValueError:
                    raise QueryError(f"Invalid date: {arg}")
            return float(arg) if name in ("Double", "NumberDecimal") else int(arg)
        raise QueryError(f"Unsupported value or function: {name}")

    def number(self) -> Any:
        m = re.compile(r"-?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?").match(self.s, self.i)
        if not m:
            raise QueryError(f"Bad number at position {self.i}")
        self.i = m.end()
        t = m.group(0)
        return float(t) if any(x in t for x in ".eE") else int(t)

    def string(self) -> str:
        q = self.s[self.i]
        self.i += 1
        out = []
        while self.i < len(self.s) and self.s[self.i] != q:
            if self.s[self.i] == "\\" and self.i + 1 < len(self.s):
                self.i += 1
                out.append({"n": "\n", "t": "\t"}.get(self.s[self.i], self.s[self.i]))
            else:
                out.append(self.s[self.i])
            self.i += 1
        if self.i >= len(self.s):
            raise QueryError("Unterminated string")
        self.i += 1
        return "".join(out)

    def regex(self) -> Any:
        import bson.regex as bre

        self.i += 1
        start = self.i
        while self.i < len(self.s) and self.s[self.i] != "/":
            self.i += 2 if self.s[self.i] == "\\" else 1
        pat = self.s[start:self.i]
        self.i += 1
        m = re.compile(r"[a-z]*").match(self.s, self.i)
        self.i = m.end()
        return bre.Regex(pat, m.group(0))

    def arr(self) -> List[Any]:
        self.eat("[")
        out: List[Any] = []
        while self.peek() != "]":
            out.append(self.value())
            if self.peek() == ",":
                self.i += 1
            elif self.peek() != "]":
                raise QueryError(f"Syntax error at position {self.i}: expected ',' or ']'")
        self.eat("]")
        return out

    def obj(self) -> Dict[str, Any]:
        self.eat("{")
        out: Dict[str, Any] = {}
        while self.peek() != "}":
            c = self.peek()
            key = self.string() if c in "\"'" else (self.number() if c.isdigit() else self.ident())
            self.eat(":")
            out[str(key)] = self.value()
            if self.peek() == ",":
                self.i += 1
            elif self.peek() != "}":
                raise QueryError(f"Syntax error at position {self.i}: expected ',' or '}}' near “{self.s[self.i:self.i + 15]}”")
        self.eat("}")
        return out

    def args(self) -> List[Any]:
        self.eat("(")
        out: List[Any] = []
        while self.peek() != ")":
            out.append(self.value())
            if self.peek() == ",":
                self.i += 1
            elif self.peek() != ")":
                raise QueryError(f"Syntax error at position {self.i}: expected ',' or ')'")
        self.eat(")")
        return out


def parse_statement(text: str) -> Tuple[str, str, List[Any], List[Tuple[str, List[Any]]]]:
    p = _P(text.strip().rstrip(";"))
    if p.ident() != "db":
        raise QueryError("Queries must start with db.<collection>… e.g. db.users.find({})")
    p.eat(".")
    coll = p.ident()
    if coll == "getCollection":
        coll = p.args()[0]
    p.eat(".")
    method = p.ident()
    args = p.args()
    chain: List[Tuple[str, List[Any]]] = []
    while p.peek() == ".":
        p.i += 1
        chain.append((p.ident(), p.args()))
    if p.peek():
        raise QueryError(f"Unexpected text at position {p.i}: “{p.s[p.i:p.i + 20]}”")
    return coll, method, args, chain


def _scan_forbidden(node: Any) -> None:
    if isinstance(node, dict):
        for k, v in node.items():
            if k in FORBIDDEN_OPS:
                raise QueryError(f"{k} is not allowed in the practice database")
            _scan_forbidden(v)
    elif isinstance(node, list):
        for v in node:
            _scan_forbidden(v)


# --------------------------------------------------------------------------- datasets
def _rng(seed: int):
    state = [seed]

    def nxt() -> int:
        state[0] = (state[0] * 1103515245 + 12345) & 0x7FFFFFFF
        return state[0]

    return nxt


def build_dataset() -> Dict[str, List[Dict[str, Any]]]:
    r = _rng(42)
    pick = lambda xs: xs[r() % len(xs)]  # noqa: E731
    first = ["Aarav", "Maya", "Liam", "Zara", "Noah", "Isha", "Kenji", "Sofia", "Omar", "Chloe", "Ravi", "Elena", "Tariq", "Mei", "Lucas", "Nia"]
    last = ["Sharma", "Patel", "Nguyen", "Garcia", "Kim", "Okafor", "Silva", "Rossi", "Khan", "Meyer"]
    countries = ["IN", "US", "DE", "BR", "JP", "NG", "FR", "GB"]
    interests = ["backend", "frontend", "devops", "data", "ml", "security", "mobile", "databases"]
    base = datetime(2025, 1, 1, tzinfo=timezone.utc)
    users = []
    for i in range(1, 41):
        n = f"{pick(first)} {pick(last)}"
        users.append({
            "_id": i, "name": n, "email": f"{n.lower().replace(' ', '.')}{i}@campus.dev", "country": pick(countries),
            "age": 17 + r() % 30, "plan": pick(["free", "free", "pro", "team"]), "active": r() % 5 != 0,
            "signupDate": base + timedelta(days=r() % 500), "interests": sorted({pick(interests), pick(interests)}),
        })
    cats = {"keyboards": ["Mech Keyboard", "Compact Keyboard"], "monitors": ["4K Monitor", "Ultrawide Monitor", "Portable Monitor"],
            "audio": ["Headphones", "Studio Mic", "Speaker"], "accessories": ["USB Hub", "Laptop Stand", "Webcam", "Mouse Pad", "Desk Lamp"],
            "storage": ["SSD 1TB", "SSD 2TB", "USB Drive"], "networking": ["Router", "Ethernet Switch"]}
    products, pid = [], 1
    for cat, names in cats.items():
        for nm in names:
            products.append({"_id": pid, "sku": f"SKU-{1000 + pid}", "name": nm, "category": cat, "price": 15 + r() % 400,
                             "stock": r() % 120, "rating": round(3 + (r() % 21) / 10, 1),
                             "tags": sorted({pick(["new", "sale", "popular", "eco", "premium"]), pick(["wireless", "wired", "usb-c", "compact"])})})
            pid += 1
    orders = []
    for i in range(1, 81):
        items, total = [], 0
        for _ in range(1 + r() % 3):
            p = pick(products)
            q = 1 + r() % 3
            items.append({"productId": p["_id"], "qty": q, "price": p["price"]})
            total += q * p["price"]
        orders.append({"_id": i, "userId": 1 + r() % 40, "items": items, "total": total,
                       "status": pick(["paid", "paid", "shipped", "shipped", "pending", "cancelled"]),
                       "createdAt": base + timedelta(days=200 + r() % 300, hours=r() % 24)})
    courses = []
    titles = [("Intro to Node.js", "beginner", ["backend", "node"]), ("Express APIs", "intermediate", ["backend", "node"]),
              ("FastAPI in Practice", "intermediate", ["backend", "python"]), ("MongoDB Foundations", "beginner", ["databases"]),
              ("Aggregation Mastery", "advanced", ["databases"]), ("React Basics", "beginner", ["frontend"]),
              ("Advanced TypeScript", "advanced", ["frontend"]), ("Docker for Developers", "intermediate", ["devops"]),
              ("Auth & Security", "advanced", ["backend", "security"]), ("Data Structures", "beginner", ["dsa"]),
              ("System Design", "advanced", ["architecture"]), ("Testing APIs", "intermediate", ["backend", "testing"])]
    for i, (t, lvl, tags) in enumerate(titles, 1):
        courses.append({"_id": i, "title": t, "level": lvl, "tags": tags, "durationHours": 4 + r() % 20, "price": (r() % 6) * 10,
                        "enrolled": sorted({1 + r() % 40 for _ in range(3 + r() % 10)})})
    return {"users": users, "products": products, "orders": orders, "courses": courses}


# --------------------------------------------------------------------------- engine
_client: Optional[AsyncIOMotorClient] = None


def _effective_uri() -> str:
    return (settings.LAB_MONGODB_URI or settings.MONGODB_URI).strip()


def _db():
    global _client
    if _client is None:
        _client = AsyncIOMotorClient(_effective_uri(), serverSelectionTimeoutMS=8000)
    return _client[settings.LAB_DB_NAME]


def _prefix(user_id: str) -> str:
    return "u" + hashlib.sha1(user_id.encode()).hexdigest()[:10] + "__"


def _ns(user_id: str, name: str) -> str:
    return _prefix(user_id) + name


def _check_name(name: str) -> None:
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]{0,29}", name):
        raise QueryError(f"Invalid collection name: {name!r}")


def to_json(obj: Any) -> Any:
    return json.loads(json_util.dumps(obj, json_options=json_util.RELAXED_JSON_OPTIONS))


async def ensure_seeded(user_id: str) -> None:
    db = _db()
    marker = _ns(user_id, "users")
    try:
        existing = await db.list_collection_names()
    except PyMongoError as exc:
        raise QueryError(f"Practice MongoDB is not reachable. Check MONGODB_URI / LAB_MONGODB_URI in backend/.env. ({type(exc).__name__})", 503)
    if marker not in existing:
        await reset_dataset(user_id)


async def reset_dataset(user_id: str) -> Dict[str, int]:
    db = _db()
    pre = _prefix(user_id)
    try:
        for name in await db.list_collection_names():
            if name.startswith(pre):
                await db.drop_collection(name)
        counts = {}
        for name, docs in build_dataset().items():
            await db[_ns(user_id, name)].insert_many(docs)
            counts[name] = len(docs)
        return counts
    except PyMongoError as exc:
        raise QueryError(f"Practice MongoDB error: {exc}", 503)


async def list_collections(user_id: str) -> List[Dict[str, Any]]:
    await ensure_seeded(user_id)
    db = _db()
    pre = _prefix(user_id)
    out = []
    for name in sorted(n for n in await db.list_collection_names() if n.startswith(pre)):
        short = name[len(pre):]
        col = db[name]
        sample = await col.find({}).sort("_id", 1).limit(3).to_list(length=3)
        idx = [{"name": i["name"], "key": dict(i["key"])} for i in await col.list_indexes().to_list(length=20)]
        out.append({"name": short, "count": await col.estimated_document_count(), "sample": to_json(sample), "indexes": idx,
                    "fields": sorted({k for d in sample for k in d})})
    return out


def _rewrite_pipeline(user_id: str, pipeline: List[Any]) -> List[Any]:
    for stage in pipeline:
        if not isinstance(stage, dict) or len(stage) != 1:
            raise QueryError("Each pipeline stage must be an object with one $stage key")
        (op, spec), = stage.items()
        if op in ("$lookup", "$graphLookup") and isinstance(spec, dict):
            frm = spec.get("from")
            if isinstance(frm, str):
                _check_name(frm)
                spec["from"] = _ns(user_id, frm)
            for sub in ("pipeline",):
                if isinstance(spec.get(sub), list):
                    spec[sub] = _rewrite_pipeline(user_id, spec[sub])
        if op == "$unionWith":
            name = spec if isinstance(spec, str) else (spec or {}).get("coll")
            if isinstance(name, str):
                _check_name(name)
                if isinstance(spec, str):
                    stage[op] = _ns(user_id, name)
                else:
                    spec["coll"] = _ns(user_id, name)
        if op == "$facet" and isinstance(spec, dict):
            for k, v in list(spec.items()):
                spec[k] = _rewrite_pipeline(user_id, v)
    return pipeline


READ_METHODS = {"find", "findOne", "countDocuments", "estimatedDocumentCount", "distinct", "aggregate", "getIndexes"}
WRITE_METHODS = {"insertOne", "insertMany", "updateOne", "updateMany", "deleteOne", "deleteMany", "replaceOne", "createIndex", "dropIndex",
                 "findOneAndUpdate", "findOneAndDelete"}


async def execute(user_id: str, text: str) -> Dict[str, Any]:
    if len(text) > 6000:
        raise QueryError("Query too long")
    coll_name, method, args, chain = parse_statement(text)
    _check_name(coll_name)
    for a in args:
        _scan_forbidden(a)
    if method not in READ_METHODS | WRITE_METHODS:
        raise QueryError(f"Method '{method}' is not supported. Supported: {', '.join(sorted(READ_METHODS | WRITE_METHODS))}")
    await ensure_seeded(user_id)
    db = _db()
    pre = _prefix(user_id)
    if coll_name not in BASE_COLLECTIONS:
        existing = {n[len(pre):] for n in await db.list_collection_names() if n.startswith(pre)}
        if coll_name not in existing and len(existing - set(BASE_COLLECTIONS)) >= MAX_EXTRA_COLLECTIONS:
            raise QueryError("Practice limit reached: too many custom collections")
    col = db[_ns(user_id, coll_name)]
    start = time.perf_counter()
    kind = "read"
    result: Any = None
    summary: Dict[str, Any] = {}
    try:
        before = await col.estimated_document_count()
        if method == "find":
            cur = col.find(args[0] if args else {}, args[1] if len(args) > 1 else None, max_time_ms=MAX_TIME_MS)
            explain = False
            has_limit = False
            for name, a in chain:
                if name == "sort":
                    cur = cur.sort(list(a[0].items()))
                elif name == "limit":
                    cur = cur.limit(int(a[0]))
                    has_limit = True
                elif name == "skip":
                    cur = cur.skip(int(a[0]))
                elif name == "project":
                    cur = col.find(args[0] if args else {}, a[0], max_time_ms=MAX_TIME_MS)
                elif name == "explain":
                    explain = True
                elif name in ("toArray", "pretty", "forEach"):
                    pass
                elif name == "count":
                    result = await col.count_documents(args[0] if args else {})
                else:
                    raise QueryError(f"Cursor method '{name}' is not supported")
            if explain:
                ex = await cur.explain()
                result = _summarise_explain(ex)
                summary["explain"] = True
            elif result is None:
                result = await cur.limit(MAX_DOCS + 1).to_list(length=MAX_DOCS + 1) if not has_limit else await cur.to_list(length=MAX_DOCS + 1)
        elif method == "findOne":
            result = await col.find_one(args[0] if args else {}, args[1] if len(args) > 1 else None)
        elif method == "countDocuments":
            result = await col.count_documents(args[0] if args else {}, maxTimeMS=MAX_TIME_MS)
        elif method == "estimatedDocumentCount":
            result = before
        elif method == "distinct":
            result = await col.distinct(args[0], args[1] if len(args) > 1 else {}, maxTimeMS=MAX_TIME_MS)
        elif method == "aggregate":
            if not args or not isinstance(args[0], list):
                raise QueryError("aggregate() needs an array of pipeline stages")
            pipeline = _rewrite_pipeline(user_id, args[0])
            if any(n == "explain" for n, _ in chain):
                ex = await db.command({"explain": {"aggregate": col.name, "pipeline": pipeline, "cursor": {}}, "verbosity": "queryPlanner"})
                result = _summarise_explain(ex)
                summary["explain"] = True
            else:
                result = await col.aggregate(pipeline, maxTimeMS=MAX_TIME_MS).to_list(length=MAX_DOCS + 1)
        elif method == "getIndexes":
            result = [{"name": i["name"], "key": dict(i["key"]), **({"unique": True} if i.get("unique") else {})} for i in await col.list_indexes().to_list(length=50)]
        else:
            kind = "write"
            if method == "insertOne":
                r = await col.insert_one(args[0])
                result = {"acknowledged": True, "insertedId": to_json(r.inserted_id)}
            elif method == "insertMany":
                if len(args[0]) > 500:
                    raise QueryError("insertMany limited to 500 documents in the lab")
                r = await col.insert_many(args[0])
                result = {"acknowledged": True, "insertedCount": len(r.inserted_ids)}
            elif method in ("updateOne", "updateMany"):
                opts = args[2] if len(args) > 2 else {}
                fn = col.update_one if method == "updateOne" else col.update_many
                r = await fn(args[0], args[1], upsert=bool(opts.get("upsert")))
                result = {"acknowledged": True, "matchedCount": r.matched_count, "modifiedCount": r.modified_count,
                          "upsertedId": to_json(r.upserted_id)}
            elif method == "replaceOne":
                r = await col.replace_one(args[0], args[1])
                result = {"acknowledged": True, "matchedCount": r.matched_count, "modifiedCount": r.modified_count}
            elif method in ("deleteOne", "deleteMany"):
                r = await (col.delete_one if method == "deleteOne" else col.delete_many)(args[0])
                result = {"acknowledged": True, "deletedCount": r.deleted_count}
            elif method == "createIndex":
                keys = list(args[0].items())
                opts = args[1] if len(args) > 1 else {}
                name = await col.create_index(keys, **{k: v for k, v in opts.items() if k in ("unique", "name", "sparse", "expireAfterSeconds")})
                result = name
            elif method == "dropIndex":
                await col.drop_index(args[0])
                result = {"ok": 1}
            elif method == "findOneAndUpdate":
                result = await col.find_one_and_update(args[0], args[1])
            elif method == "findOneAndDelete":
                result = await col.find_one_and_delete(args[0])
            after = await col.estimated_document_count()
            summary.update(count_before=before, count_after=after, collection=coll_name)
    except QueryError:
        raise
    except PyMongoError as exc:
        raise QueryError(f"MongoDB error: {getattr(exc, 'details', None) and exc.details.get('errmsg') or exc}")
    except (TypeError, KeyError, IndexError, AttributeError, ValueError) as exc:
        raise QueryError(f"Invalid arguments for {method}(): {exc}")
    docs = result if isinstance(result, list) else None
    truncated = bool(docs and len(docs) > MAX_DOCS)
    if truncated:
        docs = docs[:MAX_DOCS]
        result = docs
    payload = to_json(result)
    columns = sorted({k for d in payload if isinstance(d, dict) for k in d}) if isinstance(payload, list) else []
    out = {"ok": True, "method": method, "kind": kind, "result": payload, "columns": columns,
           "count": len(payload) if isinstance(payload, list) else None, "truncated": truncated,
           "execution_ms": round((time.perf_counter() - start) * 1000, 2), **summary}
    if kind == "write":
        snap = await col.find({}).sort("_id", -1).limit(8).to_list(length=8)
        out["collection_tail"] = to_json(snap)
    return out


def _summarise_explain(ex: Dict[str, Any]) -> Dict[str, Any]:
    def walk(plan: Any) -> List[str]:
        out: List[str] = []
        if isinstance(plan, dict):
            if "stage" in plan:
                out.append(plan["stage"] + (f" ({plan['indexName']})" if plan.get("indexName") else ""))
            for v in plan.values():
                out += walk(v)
        elif isinstance(plan, list):
            for v in plan:
                out += walk(v)
        return out

    qp = ex.get("queryPlanner") or (ex.get("stages") or [{}])[0].get("$cursor", {}).get("queryPlanner", {})
    stages = walk(qp.get("winningPlan", {}))
    es = ex.get("executionStats", {})
    return {"winning_plan_stages": stages, "uses_index": any(s.startswith("IXSCAN") for s in stages),
            "full_collection_scan": "COLLSCAN" in stages, "namespace_scan_note": "COLLSCAN = reads every document; IXSCAN = uses an index",
            **({"docs_examined": es.get("totalDocsExamined"), "returned": es.get("nReturned")} if es else {})}


# --------------------------------------------------------------------------- challenges
CHALLENGES: List[Dict[str, Any]] = [
    {"id": "find-all-pro", "topic": "Filtering", "difficulty": "Beginner", "xp": 20, "kind": "read", "ordered": False,
     "prompt": "Find every user on the `pro` plan who is currently `active`.", "collection": "users",
     "reference": 'db.users.find({ plan: "pro", active: true })', "hint": "Combine two equality conditions in one filter document."},
    {"id": "count-india", "topic": "Counting", "difficulty": "Beginner", "xp": 20, "kind": "read", "ordered": True,
     "prompt": "How many users have `country` equal to `IN`? Return the number.", "collection": "users",
     "reference": 'db.users.countDocuments({ country: "IN" })', "hint": "countDocuments takes a filter."},
    {"id": "cheap-sorted", "topic": "Sorting", "difficulty": "Beginner", "xp": 25, "kind": "read", "ordered": True,
     "prompt": "List the 5 cheapest products that are in stock (stock > 0), cheapest first.", "collection": "products",
     "reference": "db.products.find({ stock: { $gt: 0 } }).sort({ price: 1, _id: 1 }).limit(5)",
     "hint": "Sort by price ascending; add _id as a tiebreaker so results are deterministic."},
    {"id": "projection-names", "topic": "Projection", "difficulty": "Beginner", "xp": 25, "kind": "read", "ordered": True,
     "prompt": "Return only `name` and `email` (no `_id`) of users aged 30 or older, ordered by `name` then `_id`.", "collection": "users",
     "reference": "db.users.find({ age: { $gte: 30 } }, { _id: 0, name: 1, email: 1 }).sort({ name: 1, email: 1 })",
     "hint": "Second argument of find() is the projection. Sort by name, then email."},
    {"id": "array-tag", "topic": "Arrays", "difficulty": "Intermediate", "xp": 30, "kind": "read", "ordered": False,
     "prompt": "Find products tagged `sale` that cost less than 100.", "collection": "products",
     "reference": 'db.products.find({ tags: "sale", price: { $lt: 100 } })', "hint": "Matching a value inside an array uses plain equality."},
    {"id": "or-orders", "topic": "Logical operators", "difficulty": "Intermediate", "xp": 30, "kind": "read", "ordered": False,
     "prompt": "Find orders that are either `cancelled` or have a total above 600.", "collection": "orders",
     "reference": 'db.orders.find({ $or: [{ status: "cancelled" }, { total: { $gt: 600 } }] })', "hint": "$or takes an array of filters."},
    {"id": "agg-revenue", "topic": "Aggregation", "difficulty": "Intermediate", "xp": 45, "kind": "read", "ordered": True,
     "prompt": "Compute revenue per order status: documents `{ _id: <status>, revenue: <sum of total>, orders: <count> }`, sorted by revenue descending.",
     "collection": "orders",
     "reference": 'db.orders.aggregate([{ $group: { _id: "$status", revenue: { $sum: "$total" }, orders: { $sum: 1 } } }, { $sort: { revenue: -1 } }])',
     "hint": "$group then $sort. Use $sum: 1 to count."},
    {"id": "agg-top-products", "topic": "Aggregation", "difficulty": "Advanced", "xp": 60, "kind": "read", "ordered": True,
     "prompt": "Find the 3 best-selling products by total quantity sold across non-cancelled orders. Output `{ _id: productId, sold: qty }`, highest first (break ties by _id ascending).",
     "collection": "orders",
     "reference": 'db.orders.aggregate([{ $match: { status: { $ne: "cancelled" } } }, { $unwind: "$items" }, { $group: { _id: "$items.productId", sold: { $sum: "$items.qty" } } }, { $sort: { sold: -1, _id: 1 } }, { $limit: 3 }])',
     "hint": "$match → $unwind the items array → $group → $sort → $limit."},
    {"id": "lookup-user-orders", "topic": "Relationships", "difficulty": "Advanced", "xp": 70, "kind": "read", "ordered": True,
     "prompt": "Join orders to users: for each of the 5 highest-value orders (by `total`, ties by _id), output `{ _id: orderId, total, buyer: <user name> }`.",
     "collection": "orders",
     "reference": 'db.orders.aggregate([{ $sort: { total: -1, _id: 1 } }, { $limit: 5 }, { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "u" } }, { $unwind: "$u" }, { $project: { total: 1, buyer: "$u.name" } }])',
     "hint": "$lookup references another collection by field; $unwind the resulting array."},
    {"id": "update-stock", "topic": "Updates", "difficulty": "Intermediate", "xp": 35, "kind": "write", "check_collection": "products",
     "prompt": "Apply a 10% discount (multiply by 0.9) to the price of every product in the `monitors` category, in ONE operation.", "collection": "products",
     "reference": 'db.products.updateMany({ category: "monitors" }, { $mul: { price: 0.9 } })', "hint": "updateMany with the $mul operator."},
    {"id": "delete-cancelled", "topic": "Deletes", "difficulty": "Intermediate", "xp": 30, "kind": "write", "check_collection": "orders",
     "prompt": "Delete all `cancelled` orders.", "collection": "orders",
     "reference": 'db.orders.deleteMany({ status: "cancelled" })', "hint": "deleteMany with a filter. Test it on the playground first."},
    {"id": "insert-course", "topic": "Inserts", "difficulty": "Beginner", "xp": 25, "kind": "write", "check_collection": "courses", "ignore_ids": True,
     "prompt": 'Insert a new course `{ title: "Redis Basics", level: "beginner", tags: ["databases"], durationHours: 6, price: 0, enrolled: [] }`.',
     "collection": "courses",
     "reference": 'db.courses.insertOne({ title: "Redis Basics", level: "beginner", tags: ["databases"], durationHours: 6, price: 0, enrolled: [] })',
     "hint": "insertOne with the document."},
    {"id": "index-email", "topic": "Indexes", "difficulty": "Intermediate", "xp": 40, "kind": "index", "check_collection": "users",
     "prompt": "Make lookups by email fast and enforce uniqueness: create a UNIQUE index on `users.email`.", "collection": "users",
     "reference": "db.users.createIndex({ email: 1 }, { unique: true })", "hint": "createIndex's second argument takes { unique: true }."},
    {"id": "index-compound", "topic": "Query optimization", "difficulty": "Advanced", "xp": 55, "kind": "index", "check_collection": "orders",
     "prompt": "The query `db.orders.find({ status: \"paid\" }).sort({ createdAt: -1 })` is slow. Create ONE compound index that supports both the filter and the sort.",
     "collection": "orders", "reference": "db.orders.createIndex({ status: 1, createdAt: -1 })",
     "hint": "Equality field first, then the sort field."},
]


def public_challenges() -> List[Dict[str, Any]]:
    return [{k: v for k, v in c.items() if k not in ("reference", "ordered", "ignore_ids", "check_collection")} for c in CHALLENGES]


def _normalise(obj: Any, ignore_ids: bool = False) -> Any:
    obj = to_json(obj)

    def walk(x: Any) -> Any:
        if isinstance(x, dict):
            if "$oid" in x:
                return "<oid>"
            return {k: walk(v) for k, v in sorted(x.items()) if not (ignore_ids and k == "_id")}
        if isinstance(x, list):
            return [walk(v) for v in x]
        if isinstance(x, float):
            return round(x, 6)
        return x

    return walk(obj)


async def _snapshot(user_id: str, coll: str, ignore_ids: bool) -> Any:
    col = _db()[_ns(user_id, coll)]
    docs = await col.find({}).sort("_id", 1).to_list(length=1000)
    norm = [_normalise(d, ignore_ids) for d in docs]
    return sorted(norm, key=lambda d: json.dumps(d, sort_keys=True))


async def grade_challenge(user_id: str, cid: str, query: str) -> Dict[str, Any]:
    ch = next((c for c in CHALLENGES if c["id"] == cid), None)
    if not ch:
        raise QueryError("Unknown challenge", 404)
    if len(query) > 3000:
        raise QueryError("Query too long")
    ign = ch.get("ignore_ids", False)
    kind = ch["kind"]
    await reset_dataset(user_id)
    student = await execute(user_id, query)
    if kind == "read":
        s_res = _normalise(student["result"])
        await reset_dataset(user_id)
        ref = await execute(user_id, ch["reference"])
        r_res = _normalise(ref["result"])
        if not ch.get("ordered") and isinstance(s_res, list) and isinstance(r_res, list):
            s_res = sorted(s_res, key=lambda d: json.dumps(d, sort_keys=True))
            r_res = sorted(r_res, key=lambda d: json.dumps(d, sort_keys=True))
        ok = s_res == r_res
        detail = "Your result matches the expected result." if ok else (
            f"Expected {len(r_res) if isinstance(r_res, list) else 'a value'}"
            f"{' documents' if isinstance(r_res, list) else ''} but your query returned "
            f"{len(s_res) if isinstance(s_res, list) else 'a value'}{' documents' if isinstance(s_res, list) else ''}"
            + (". The documents differ (check fields, order and values)." if isinstance(s_res, list) and isinstance(r_res, list) and len(s_res) == len(r_res) else "."))
    else:
        coll = ch["check_collection"]
        if kind == "index":
            s_idx = sorted(json.dumps(i["key"]) + str(bool(i.get("unique"))) for i in (await execute(user_id, f"db.{coll}.getIndexes()"))["result"])
            await reset_dataset(user_id)
            await execute(user_id, ch["reference"])
            r_idx = sorted(json.dumps(i["key"]) + str(bool(i.get("unique"))) for i in (await execute(user_id, f"db.{coll}.getIndexes()"))["result"])
            ok = s_idx == r_idx
            detail = "Index definition matches." if ok else "The indexes on the collection don't match what was asked (check keys, order and uniqueness)."
        else:
            s_snap = await _snapshot(user_id, coll, ign)
            await reset_dataset(user_id)
            await execute(user_id, ch["reference"])
            r_snap = await _snapshot(user_id, coll, ign)
            ok = s_snap == r_snap
            detail = ("The collection ended up in the expected state." if ok
                      else f"The collection state differs from the expected result ({len(s_snap)} documents vs {len(r_snap)} expected, or field values differ).")
    await reset_dataset(user_id)
    return {"passed": ok, "detail": detail, "student_result": student.get("result") if kind == "read" else student.get("result"), "challenge": cid, "xp": ch["xp"]}
