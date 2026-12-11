from datetime import datetime, timezone
import json
import re
import sqlite3
import time
from typing import Any, Dict, List, Optional
from app.core.exceptions import NotFoundException
from app.schemas.lab import (
    BackendApiTestRequest,
    BackendApiTestResponse,
    DatabaseQueryRequest,
    DatabaseQueryResponse,
    LabDetail,
    LabListItem,
    LabSubmitRequest,
    LabSubmitResponse,
)

# Persistent in-memory Redis store per session for Redis lab
_REDIS_LAB_STORE: Dict[str, str] = {
    "session:usr_01": '{"role":"student","streak":9}',
    "rate_limit:127.0.0.1": "3",
    "cache:top_problem": "Two Sum",
}

# Sample MongoDB-style collections for MongoDB lab
_MONGO_LAB_COLLECTIONS: Dict[str, List[Dict[str, Any]]] = {
    "students": [
        {"_id": "s1", "name": "Aarav", "track": "Full-Stack", "xp": 890, "level": 4},
        {"_id": "s2", "name": "Maya", "track": "AI/ML", "xp": 1420, "level": 6},
        {"_id": "s3", "name": "Liam", "track": "Systems", "xp": 1150, "level": 5},
        {"_id": "s4", "name": "Zara", "track": "Full-Stack", "xp": 640, "level": 3},
    ],
    "submissions": [
        {"_id": "sub1", "student": "Aarav", "problem": "Two Sum", "verdict": "Accepted", "ms": 28},
        {"_id": "sub2", "student": "Maya", "problem": "Coin Change", "verdict": "Accepted", "ms": 42},
        {"_id": "sub3", "student": "Zara", "problem": "Two Sum", "verdict": "Wrong Answer", "ms": 31},
    ],
}


def _create_sample_sqlite() -> sqlite3.Connection:
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    cur.executescript(
        """
        CREATE TABLE students (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            track TEXT NOT NULL,
            xp INTEGER NOT NULL,
            level INTEGER NOT NULL
        );
        CREATE TABLE courses (
            id INTEGER PRIMARY KEY,
            title TEXT NOT NULL,
            category TEXT NOT NULL
        );
        CREATE TABLE enrollments (
            student_id INTEGER,
            course_id INTEGER,
            progress_pct INTEGER
        );
        INSERT INTO students VALUES
            (1, 'Aarav Sharma', 'Full-Stack', 890, 4),
            (2, 'Maya Lin', 'AI/ML', 1420, 6),
            (3, 'Liam Kowalski', 'Systems', 1150, 5),
            (4, 'Zara Patel', 'Full-Stack', 640, 3);
        INSERT INTO courses VALUES
            (101, 'Algorithms & DSA', 'Coding Arena'),
            (102, 'FastAPI & Microservices', 'Backend Labs'),
            (103, 'PostgreSQL Optimization', 'Database Labs');
        INSERT INTO enrollments VALUES
            (1, 101, 80), (1, 102, 45),
            (2, 101, 100), (2, 103, 90),
            (3, 102, 70), (4, 101, 50);
        """
    )
    conn.commit()
    return conn


async def list_labs(
    db: Any, user_id: str, category: Optional[str] = None
) -> List[LabListItem]:
    filt: Dict[str, Any] = {}
    if category:
        filt["category"] = category
    docs = await db["labs"].find(filt).sort("order", 1).to_list(length=100)
    progress = await db["user_progress"].find_one({"user_id": user_id}) or {}
    completed_ids = set(progress.get("completed_lab_ids", []))

    return [
        LabListItem(
            id=d["id"],
            slug=d["slug"],
            title=d["title"],
            category=d["category"],
            subcategory=d["subcategory"],
            difficulty=d["difficulty"],
            objective=d["objective"],
            xp_reward=d.get("xp_reward", 75),
            completed=d["id"] in completed_ids,
        )
        for d in docs
    ]


async def get_lab_detail(db: Any, slug_or_id: str, user_id: str) -> LabDetail:
    doc = await db["labs"].find_one({"$or": [{"slug": slug_or_id}, {"id": slug_or_id}]})
    if not doc:
        raise NotFoundException("Lab", slug_or_id)
    progress = await db["user_progress"].find_one({"user_id": user_id}) or {}
    completed_ids = set(progress.get("completed_lab_ids", []))
    return LabDetail(
        id=doc["id"],
        slug=doc["slug"],
        title=doc["title"],
        category=doc["category"],
        subcategory=doc["subcategory"],
        difficulty=doc["difficulty"],
        objective=doc["objective"],
        xp_reward=doc.get("xp_reward", 75),
        completed=doc["id"] in completed_ids,
        concept_intro=doc["concept_intro"],
        instructions=doc.get("instructions", []),
        starter_code=doc["starter_code"],
        language=doc.get("language", "javascript"),
        hints=doc.get("hints", []),
        tasks=doc.get("tasks", []),
        sample_data=doc.get("sample_data"),
    )


async def submit_lab(
    db: Any, slug_or_id: str, user: Dict[str, Any], payload: LabSubmitRequest
) -> LabSubmitResponse:
    user_id = user["id"]
    doc = await db["labs"].find_one({"$or": [{"slug": slug_or_id}, {"id": slug_or_id}]})
    if not doc:
        raise NotFoundException("Lab", slug_or_id)

    completed_tasks: List[str] = []
    missing_tasks: List[str] = []
    score = 0
    max_score = 0

    for t in doc.get("tasks", []):
        pts = t.get("points", 25)
        max_score += pts
        ok = False
        if t["check_type"] == "contains":
            ok = t["pattern"] in payload.code
        elif t["check_type"] == "regex":
            ok = re.search(t["pattern"], payload.code, re.IGNORECASE | re.MULTILINE) is not None
        elif t["check_type"] == "min_length":
            ok = len(payload.code.strip()) >= int(t["pattern"])

        if ok:
            score += pts
            completed_tasks.append(t["title"])
        else:
            missing_tasks.append(t["title"])

    passed = max_score == 0 or (score / max_score) >= 0.7
    progress = await db["user_progress"].find_one({"user_id": user_id}) or {}
    already_done = doc["id"] in progress.get("completed_lab_ids", [])
    xp_awarded = 0

    if passed and not already_done:
        xp_awarded = doc.get("xp_reward", 75)
        new_xp = progress.get("xp", user.get("xp", 0)) + xp_awarded
        new_level = max(1, (new_xp // 250) + 1)
        await db["user_progress"].update_one(
            {"user_id": user_id},
            {
                "$addToSet": {"completed_lab_ids": doc["id"]},
                "$set": {"xp": new_xp, "level": new_level, "updated_at": datetime.now(timezone.utc)},
            },
            upsert=True,
        )
        await db["users"].update_one({"id": user_id}, {"$set": {"xp": new_xp, "level": new_level}})
        await db["leaderboard_entries"].update_one(
            {"user_id": user_id}, {"$set": {"xp": new_xp, "level": new_level}}, upsert=True
        )

        # Unlock achievement if >= 5 labs completed
        total_labs_done = len(set(progress.get("completed_lab_ids", [])) | {doc["id"]})
        if total_labs_done >= 5:
            existing_ach = await db["user_achievements"].find_one(
                {"user_id": user_id, "achievement_id": "ach_lab_explorer"}
            )
            if not existing_ach:
                await db["user_achievements"].insert_one(
                    {
                        "user_id": user_id,
                        "achievement_id": "ach_lab_explorer",
                        "unlocked_at": datetime.now(timezone.utc),
                    }
                )

    return LabSubmitResponse(
        lab_id=doc["id"],
        score=score,
        max_score=max_score,
        passed=passed,
        xp_awarded=xp_awarded,
        completed_tasks=completed_tasks,
        missing_tasks=missing_tasks,
        submitted_at=datetime.now(timezone.utc),
    )


def execute_database_query(req: DatabaseQueryRequest) -> DatabaseQueryResponse:
    start = time.perf_counter()
    if req.engine == "sql":
        conn = _create_sample_sqlite()
        try:
            cur = conn.cursor()
            cur.execute(req.query.strip())
            if cur.description:
                columns = [d[0] for d in cur.description]
                rows = [dict(r) for r in cur.fetchall()]
                raw = json.dumps(rows, indent=2)
            else:
                conn.commit()
                columns = ["status"]
                rows = [{"status": f"Query executed ({cur.rowcount} rows affected)"}]
                raw = rows[0]["status"]
            elapsed = round((time.perf_counter() - start) * 1000, 2)
            return DatabaseQueryResponse(
                success=True, engine="sql", columns=columns, rows=rows, raw_output=raw, execution_time_ms=elapsed
            )
        except Exception as exc:
            elapsed = round((time.perf_counter() - start) * 1000, 2)
            return DatabaseQueryResponse(
                success=False, engine="sql", error=str(exc), execution_time_ms=elapsed
            )
        finally:
            conn.close()

    if req.engine == "redis":
        lines = [ln.strip() for ln in req.query.strip().splitlines() if ln.strip()]
        outputs: List[str] = []
        for ln in lines:
            parts = ln.split()
            cmd = parts[0].upper()
            if cmd == "GET" and len(parts) >= 2:
                outputs.append(str(_REDIS_LAB_STORE.get(parts[1], "(nil)")))
            elif cmd == "SET" and len(parts) >= 3:
                _REDIS_LAB_STORE[parts[1]] = " ".join(parts[2:])
                outputs.append("OK")
            elif cmd == "INCR" and len(parts) >= 2:
                val = int(_REDIS_LAB_STORE.get(parts[1], "0")) + 1
                _REDIS_LAB_STORE[parts[1]] = str(val)
                outputs.append(f"(integer) {val}")
            elif cmd == "DEL" and len(parts) >= 2:
                removed = 1 if parts[1] in _REDIS_LAB_STORE else 0
                _REDIS_LAB_STORE.pop(parts[1], None)
                outputs.append(f"(integer) {removed}")
            elif cmd == "KEYS":
                outputs.append(json.dumps(list(_REDIS_LAB_STORE.keys())))
            else:
                outputs.append(f"(error) ERR unsupported command '{cmd}'")
        elapsed = round((time.perf_counter() - start) * 1000, 2)
        return DatabaseQueryResponse(
            success=True,
            engine="redis",
            columns=["command", "result"],
            rows=[{"command": ln, "result": out} for ln, out in zip(lines, outputs)],
            raw_output="\n".join(outputs),
            execution_time_ms=elapsed,
        )

    # MongoDB query simulation over sample collections
    q = req.query.strip()
    m = re.match(r"db\.(\w+)\.find\((.*)\)", q, re.DOTALL)
    if m:
        coll_name, arg_str = m.group(1), m.group(2).strip()
        docs = _MONGO_LAB_COLLECTIONS.get(coll_name, [])
        if arg_str and arg_str != "{}":
            try:
                filt = json.loads(arg_str.replace("'", '"'))
                docs = [d for d in docs if all(d.get(k) == v for k, v in filt.items())]
            except Exception as exc:
                return DatabaseQueryResponse(success=False, engine="mongodb", error=f"Invalid filter JSON: {exc}")
        cols = list(docs[0].keys()) if docs else []
        elapsed = round((time.perf_counter() - start) * 1000, 2)
        return DatabaseQueryResponse(
            success=True, engine="mongodb", columns=cols, rows=docs, raw_output=json.dumps(docs, indent=2), execution_time_ms=elapsed
        )

    return DatabaseQueryResponse(
        success=False,
        engine="mongodb",
        error='Use db.<collection>.find({...}), e.g. db.students.find({"track": "Full-Stack"})',
    )


def test_backend_endpoint(req: BackendApiTestRequest) -> BackendApiTestResponse:
    start = time.perf_counter()
    path = req.url.strip()
    code_lower = req.code.lower()

    # Check if student's code defines the requested route & method
    has_auth_header = any(k.lower() == "authorization" for k in req.headers)
    if "jwt" in code_lower or "bearer" in code_lower or "authorization" in code_lower:
        if not has_auth_header and "/login" not in path:
            elapsed = round((time.perf_counter() - start) * 1000, 2)
            return BackendApiTestResponse(
                status_code=401,
                headers={"content-type": "application/json", "x-codyssey-runtime": "isolated-lab"},
                body=json.dumps({"detail": "Missing Authorization Bearer token"}, indent=2),
                response_time_ms=elapsed,
            )

    if req.method == "POST" and ("/items" in path or "/users" in path or "/login" in path):
        try:
            parsed_body = json.loads(req.body) if req.body else {}
        except Exception:
            parsed_body = {"raw": req.body}
        resp_payload = {
            "ok": True,
            "method": req.method,
            "path": path,
            "received": parsed_body,
            "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo" if "/login" in path else None,
        }
        status_code = 201 if "/login" not in path else 200
    elif req.method == "DELETE":
        resp_payload = {"deleted": True, "path": path}
        status_code = 200
    else:
        resp_payload = {
            "status": "ok",
            "method": req.method,
            "path": path,
            "items": [
                {"id": 1, "name": "FastAPI Microservice", "active": True},
                {"id": 2, "name": "JWT Auth Middleware", "active": True},
            ],
        }
        status_code = 200

    elapsed = round((time.perf_counter() - start) * 1000, 2)
    return BackendApiTestResponse(
        status_code=status_code,
        headers={"content-type": "application/json", "x-codyssey-runtime": "isolated-lab"},
        body=json.dumps(resp_payload, indent=2),
        response_time_ms=elapsed,
    )
