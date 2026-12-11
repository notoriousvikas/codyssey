"""Lab engine: workspaces, execution, grading, progress, XP and achievements."""
from __future__ import annotations

import hashlib
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.core.exceptions import AppException, NotFoundException
from app.devlabs import loader
from app.devlabs.runner import provider_for, run_job

MAX_FILES = 60
MAX_FILE_CHARS = 200_000
LEVEL_XP = 250

CATEGORIES = [
    {"id": "backend", "name": "Backend Development Lab", "route": "/labs/backend", "accent": "#4ade80",
     "tagline": "Build and test real HTTP services.", "blurb": "Node.js + Express and Python + FastAPI workspaces graded by hidden HTTP tests."},
    {"id": "frontend", "name": "Frontend Development Lab", "route": "/labs/frontend", "accent": "#fbbf24",
     "tagline": "DOM, JavaScript and UI logic.", "blurb": "Write browser-side logic and see it validated."},
    {"id": "database", "name": "Database Lab", "route": "/labs/database", "accent": "#38bdf8",
     "tagline": "Query a real MongoDB.", "blurb": "A live practice database with users, products, orders and courses."},
    {"id": "dsa", "name": "DSA & Problem-Solving Lab", "route": "/labs/dsa", "accent": "#a78bfa",
     "tagline": "Algorithms under real judging.", "blurb": "The Coding Arena: hidden test cases, verdicts, multi-language."},
    {"id": "fullstack", "name": "Full-Stack Project Lab", "route": "/labs/projects", "accent": "#fb7185",
     "tagline": "Ship complete backends milestone by milestone.", "blurb": "Product API, Auth API, Task Manager: built from an empty repo and verified end to end."},
]


class LabError(AppException):
    def __init__(self, detail: str, status_code: int = 400):
        super().__init__(status_code, detail, "LAB_ERROR")


# --------------------------------------------------------------------------- lookup helpers
def _tech(tech_id: str) -> Dict[str, Any]:
    t = loader.get_tech(tech_id)
    if not t:
        raise NotFoundException("Technology", tech_id)
    return t


def _item(tech: Dict[str, Any], kind: str, item_id: str) -> Dict[str, Any]:
    bucket = tech["exercises"] if kind == "exercise" else tech["projects"] if kind == "project" else None
    if bucket is None or item_id not in bucket:
        raise NotFoundException("Lab item", f"{kind}/{item_id}")
    return bucket[item_id]


def scope_key(tech: str, kind: str, item_id: str) -> str:
    return f"{tech}:{kind}:{item_id}"


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _clean_files(files: Dict[str, str]) -> Dict[str, str]:
    if len(files) > MAX_FILES:
        raise LabError(f"Too many files (max {MAX_FILES})")
    out: Dict[str, str] = {}
    for path, content in files.items():
        p = path.replace("\\", "/").lstrip("/")
        parts = p.split("/")
        if not p or ".." in parts or any(x == "" for x in parts) or len(p) > 120 or p.startswith(("cy_lab", ".cy", "node_modules")):
            raise LabError(f"Illegal file path: {path}")
        if len(content) > MAX_FILE_CHARS:
            raise LabError(f"{path} is too large")
        out[p] = content
    return out


# --------------------------------------------------------------------------- progress
async def _get_item_progress(db: Any, user_id: str, key: str) -> Dict[str, Any]:
    return await db["devlab_items"].find_one({"user_id": user_id, "key": key}) or {
        "user_id": user_id, "key": key, "status": "not_started", "attempts": 0, "best_passed": 0, "total": 0,
        "xp_awarded": 0, "time_spent_s": 0, "solution_revealed": False,
    }


async def _save_item_progress(db: Any, doc: Dict[str, Any]) -> None:
    doc = {k: v for k, v in doc.items() if k != "_id"}
    await db["devlab_items"].update_one({"user_id": doc["user_id"], "key": doc["key"]}, {"$set": doc}, upsert=True)


async def _all_progress(db: Any, user_id: str) -> Dict[str, Dict[str, Any]]:
    docs = await db["devlab_items"].find({"user_id": user_id}).to_list(length=2000)
    return {d["key"]: d for d in docs}


async def award_xp(db: Any, user: Dict[str, Any], amount: int, reason: str) -> int:
    if amount <= 0:
        return 0
    uid = user["id"]
    fresh = await db["users"].find_one({"id": uid}) or user
    new_xp = fresh.get("xp", 0) + amount
    new_level = max(1, new_xp // LEVEL_XP + 1)
    await db["users"].update_one({"id": uid}, {"$set": {"xp": new_xp, "level": new_level}})
    await db["user_progress"].update_one({"user_id": uid}, {"$set": {"xp": new_xp, "level": new_level, "updated_at": _now()}}, upsert=True)
    await db["leaderboard_entries"].update_one({"user_id": uid}, {"$set": {"xp": new_xp, "level": new_level}})
    await db["devlab_xp_events"].insert_one({"user_id": uid, "amount": amount, "reason": reason, "at": _now()})
    return amount


ACHIEVEMENTS = [
    ("first-pass", "First green build", "Pass your first lab test suite.", lambda s: s["exercises_done"] >= 1),
    ("five-exercises", "Warming up", "Complete 5 lab exercises.", lambda s: s["exercises_done"] >= 5),
    ("milestone-1", "Milestone maker", "Complete a project milestone.", lambda s: s["milestones_done"] >= 1),
    ("first-project", "Shipped it", "Complete a full project (all milestones + final evaluation).", lambda s: s["projects_done"] >= 1),
    ("query-novice", "Query novice", "Solve 3 database challenges.", lambda s: s["db_done"] >= 3),
    ("polyglot", "Polyglot backend", "Complete exercises in two different backend technologies.", lambda s: s["techs_touched"] >= 2),
]


def _stats(prog: Dict[str, Dict[str, Any]]) -> Dict[str, int]:
    done = [d for d in prog.values() if d.get("status") == "completed"]
    return {
        "exercises_done": sum(1 for d in done if d.get("kind") == "exercise"),
        "milestones_done": sum(1 for d in done if d.get("kind") == "milestone"),
        "projects_done": sum(1 for d in done if d.get("kind") == "project"),
        "db_done": sum(1 for d in done if d.get("kind") == "db"),
        "techs_touched": len({d.get("tech") for d in done if d.get("kind") == "exercise"}),
    }


async def _check_achievements(db: Any, user: Dict[str, Any]) -> List[Dict[str, str]]:
    prog = await _all_progress(db, user["id"])
    stats = _stats(prog)
    have = {a["code"] for a in await db["devlab_achievements"].find({"user_id": user["id"]}).to_list(length=100)}
    unlocked = []
    for code, title, desc, rule in ACHIEVEMENTS:
        if code not in have and rule(stats):
            await db["devlab_achievements"].insert_one({"user_id": user["id"], "code": code, "title": title, "description": desc, "unlocked_at": _now()})
            unlocked.append({"code": code, "title": title, "description": desc})
    return unlocked


# --------------------------------------------------------------------------- catalogue views
def _tech_card(t: Dict[str, Any]) -> Dict[str, Any]:
    return {k: t[k] for k in ("id", "category", "label", "short", "runtime", "language", "tagline", "description", "accent", "stack")} | {
        "modules": len(t["roadmap"]), "exercises": len(t["exercises"]), "projects": len(t["projects"]),
    }


def list_techs(category: Optional[str] = None) -> List[Dict[str, Any]]:
    return [_tech_card(t) for t in loader.load_all().values() if not category or t["category"] == category]


def _status(prog: Dict[str, Dict[str, Any]], key: str) -> str:
    return prog.get(key, {}).get("status", "not_started")


async def tech_detail(db: Any, user: Dict[str, Any], tech_id: str) -> Dict[str, Any]:
    t = _tech(tech_id)
    prog = await _all_progress(db, user["id"])
    exercises = {}
    for ex in t["exercises"].values():
        k = scope_key(tech_id, "exercise", ex["id"])
        p = prog.get(k, {})
        exercises[ex["id"]] = {
            "id": ex["id"], "title": ex["title"], "difficulty": ex["difficulty"], "xp": ex["xp"], "minutes": ex["minutes"],
            "module": ex["module"], "needs_mongo": ex["needs_mongo"], "status": p.get("status", "not_started"),
            "attempts": p.get("attempts", 0), "best_passed": p.get("best_passed", 0), "total": p.get("total", 0),
        }
    projects = {}
    for pr in t["projects"].values():
        pk = scope_key(tech_id, "project", pr["id"])
        ms = []
        for m in pr["milestones"]:
            mp = prog.get(f"{pk}:{m['id']}", {})
            ms.append({"id": m["id"], "title": m["title"], "xp": m["xp"], "status": mp.get("status", "not_started"),
                       "tests": len(test_titles_of(m["tests"]))})
        projects[pr["id"]] = {
            "id": pr["id"], "title": pr["title"], "difficulty": pr["difficulty"], "xp": pr["final_xp"], "summary": pr["summary"],
            "needs_mongo": pr["needs_mongo"], "status": _status(prog, pk), "milestones": ms,
        }
    modules = []
    for m in t["roadmap"]:
        ex_ids = [e for e in m.get("exercise_ids", []) if e in exercises]
        pr_ids = [p for p in m.get("project_ids", []) if p in projects]
        done = sum(1 for e in ex_ids if exercises[e]["status"] == "completed")
        modules.append({**{k: v for k, v in m.items()}, "exercise_ids": ex_ids, "project_ids": pr_ids,
                        "done": done, "total": len(ex_ids), "visited": bool(prog.get(f"{tech_id}:lesson:{m['id']}"))})
    return {"tech": _tech_card(t), "roadmap": modules, "exercises": exercises, "projects": projects, "provider_hint": provider_status()}


def test_titles_of(tests: Dict[str, str], only: Optional[List[str]] = None) -> List[Dict[str, str]]:
    titles = loader.test_titles(tests, only)
    if not titles:  # python tests: def test_xxx
        import re

        for fname, src in sorted(tests.items()):
            stem = fname.rsplit(".", 1)[0]
            stem = stem[5:] if stem.startswith("test_") else stem
            for m in re.finditer(r"^\s*(?:async\s+)?def test_(\w+)", src, re.M):
                titles.append({"file": stem, "name": m.group(1).replace("_", " ")})
    return titles


def provider_status() -> Dict[str, Any]:
    from app.services import online_compiler as oc
    from app.core.config import settings

    return {"hosted_configured": oc.configured(), "execution_provider": settings.EXECUTION_PROVIDER}


async def mark_lesson_visited(db: Any, user: Dict[str, Any], tech_id: str, module_id: str) -> None:
    await _save_item_progress(db, {"user_id": user["id"], "key": f"{tech_id}:lesson:{module_id}", "kind": "lesson", "tech": tech_id,
                                   "status": "completed", "attempts": 0, "best_passed": 0, "total": 0, "xp_awarded": 0, "time_spent_s": 0})


async def item_detail(db: Any, user: Dict[str, Any], tech_id: str, kind: str, item_id: str) -> Dict[str, Any]:
    t = _tech(tech_id)
    item = _item(t, kind, item_id)
    key = scope_key(tech_id, kind, item_id)
    ws = await db["devlab_workspaces"].find_one({"user_id": user["id"], "key": key})
    files = {f["path"]: f["content"] for f in ws["files"]} if ws else dict(item["starter_files"])
    prog = await _get_item_progress(db, user["id"], key)
    out: Dict[str, Any] = {
        "tech": _tech_card(t), "kind": kind, "id": item["id"], "title": item["title"], "difficulty": item["difficulty"],
        "files": files, "has_saved_workspace": bool(ws), "progress": _public_progress(prog),
        "needs_mongo": item["needs_mongo"], "provider": provider_for({"needs_mongo": item["needs_mongo"]}),
        "language": t["monaco_language"], "runtime": t["runtime"], "run_help": t.get("run_help", ""),
        "can_send_requests": item.get("kind", "server") == "server",
        "run_entry": item.get("run_entry"),
    }
    if kind == "exercise":
        out.update({
            "statement": item["statement"], "requirements": item["requirements"], "hints": item["hints"], "xp": item["xp"],
            "skills": item["skills"], "module": item["module"], "minutes": item["minutes"],
            "tests": [{**x, "status": "idle"} for x in test_titles_of(item["tests"])],
            "required_files": item["required_files"],
            "attempts": prog.get("attempts", 0), "can_reveal_solution": prog.get("attempts", 0) >= 3 or prog.get("status") == "completed",
        })
        if prog.get("status") == "completed" or prog.get("solution_revealed"):
            out["explanation"] = item["explanation"]
            out["solution_files"] = item["solution_files"]
    else:
        pp = await _all_progress(db, user["id"])
        ms = []
        for m in item["milestones"]:
            mp = pp.get(f"{key}:{m['id']}", {})
            ms.append({"id": m["id"], "title": m["title"], "description": m["description"], "tasks": m["tasks"], "xp": m["xp"],
                       "status": mp.get("status", "not_started"), "attempts": mp.get("attempts", 0),
                       "tests": [{**x, "status": "idle"} for x in test_titles_of(m["tests"])]})
        out.update({k: item[k] for k in ("summary", "overview", "use_case", "requirements", "api", "architecture", "structure", "final_xp")})
        out["milestones"] = ms
        out["final_tests"] = sum(len(m["tests"]) for m in ms)
    return out


def _public_progress(p: Dict[str, Any]) -> Dict[str, Any]:
    return {k: p.get(k) for k in ("status", "attempts", "best_passed", "total", "xp_awarded", "time_spent_s", "solution_revealed", "completed_at")}


# --------------------------------------------------------------------------- workspace persistence
async def save_workspace(db: Any, user: Dict[str, Any], tech_id: str, kind: str, item_id: str, files: Dict[str, str]) -> None:
    _item(_tech(tech_id), kind, item_id)
    files = _clean_files(files)
    key = scope_key(tech_id, kind, item_id)
    await db["devlab_workspaces"].update_one(
        {"user_id": user["id"], "key": key},
        {"$set": {"user_id": user["id"], "key": key, "files": [{"path": p, "content": c} for p, c in files.items()], "updated_at": _now()}},
        upsert=True,
    )


async def reset_workspace(db: Any, user: Dict[str, Any], tech_id: str, kind: str, item_id: str) -> Dict[str, str]:
    item = _item(_tech(tech_id), kind, item_id)
    key = scope_key(tech_id, kind, item_id)
    await db["devlab_workspaces"].delete_one({"user_id": user["id"], "key": key})
    return dict(item["starter_files"])


async def add_time(db: Any, user: Dict[str, Any], tech_id: str, kind: str, item_id: str, seconds: int) -> None:
    _item(_tech(tech_id), kind, item_id)
    seconds = max(0, min(int(seconds), 120))
    key = scope_key(tech_id, kind, item_id)
    p = await _get_item_progress(db, user["id"], key)
    p.update(kind=kind, tech=tech_id, time_spent_s=p.get("time_spent_s", 0) + seconds)
    if p["status"] == "not_started":
        p["status"] = "in_progress"
    await _save_item_progress(db, p)


# --------------------------------------------------------------------------- execution
def _entry_for(tech: Dict[str, Any], item: Dict[str, Any]) -> str:
    kind = item.get("kind", "server")
    if kind == "rpc":
        return f"rpc:{item['entry']}"
    if kind == "script":
        return f"script:{item['entry']}"
    return item.get("entry") or ("server.js" if tech["runtime"] == "node" else "uvicorn:app.main:app")


def _build_job(tech, item, files, mode, tests=None, only=None, requests=None, stdin="", entry_override=None) -> Dict[str, Any]:
    return {
        "runtime": tech["runtime"], "mode": mode, "entry": entry_override or _entry_for(tech, item), "files": files,
        "hidden_files": item.get("hidden_files", {}), "tests": tests or {}, "only": only or [], "requests": requests or [],
        "stdin": stdin, "needs_mongo": item.get("needs_mongo", False), "env": item.get("env", {}),
        "timeout_s": item.get("timeout_s", 30),
    }


async def run_workspace(db: Any, user: Dict[str, Any], tech_id: str, kind: str, item_id: str, files: Dict[str, str],
                        mode: str, requests: Optional[List[Dict[str, Any]]] = None, stdin: str = "") -> Dict[str, Any]:
    tech = _tech(tech_id)
    item = _item(tech, kind, item_id)
    files = _clean_files(files)
    await save_workspace(db, user, tech_id, kind, item_id, files)
    entry_override = None
    if mode == "run" and item.get("run_entry"):
        entry_override = item["run_entry"]
        mode = "run"
    job = _build_job(tech, item, files, mode if mode in ("run", "request") else "run", requests=requests, stdin=stdin, entry_override=entry_override)
    res = await run_job(job)
    return {k: res.get(k) for k in ("status", "output", "exit_code", "responses", "duration_ms", "provider", "isolation")}


def _evaluate(res: Dict[str, Any], expected: List[Dict[str, str]]) -> Dict[str, Any]:
    tests = res.get("tests", [])
    expected_n = len(expected)
    passed = sum(1 for t in tests if t["passed"])
    complete = res.get("status") in ("passed", "failed") and len(tests) >= expected_n and expected_n > 0
    return {"passed_count": passed, "total": max(expected_n, len(tests)), "all_passed": complete and passed == len(tests) and passed >= expected_n}


async def test_exercise(db: Any, user: Dict[str, Any], tech_id: str, item_id: str, files: Dict[str, str]) -> Dict[str, Any]:
    tech = _tech(tech_id)
    ex = _item(tech, "exercise", item_id)
    files = _clean_files(files)
    await save_workspace(db, user, tech_id, "exercise", item_id, files)
    missing = [f for f in ex["required_files"] if not files.get(f, "").strip()]
    res = await run_job(_build_job(tech, ex, files, "test", tests=ex["tests"]))
    tests = list(res.get("tests", []))
    for f in missing:
        tests.insert(0, {"file": "structure", "name": f"{f} exists and is not empty", "passed": False, "message": "Create this file as described in the requirements."})
    res["tests"] = tests
    verdict = _evaluate(res, test_titles_of(ex["tests"]))
    if missing:
        verdict["all_passed"] = False
    key = scope_key(tech_id, "exercise", item_id)
    prog = await _get_item_progress(db, user["id"], key)
    first_completion = verdict["all_passed"] and prog.get("status") != "completed"
    prog.update(kind="exercise", tech=tech_id, attempts=prog.get("attempts", 0) + 1,
                best_passed=max(prog.get("best_passed", 0), verdict["passed_count"]), total=verdict["total"])
    xp = 0
    if first_completion:
        base = ex["xp"]
        xp = base // 2 if prog.get("solution_revealed") else base
        prog.update(status="completed", completed_at=_now(), xp_awarded=xp)
        await award_xp(db, user, xp, f"exercise:{key}")
    elif prog.get("status") != "completed":
        prog["status"] = "in_progress"
    await _save_item_progress(db, prog)
    await _record_attempt(db, user, key, verdict, res)
    unlocked = await _check_achievements(db, user) if first_completion else []
    return _test_response(res, verdict, xp, unlocked, prog, ex)


async def _record_attempt(db: Any, user: Dict[str, Any], key: str, verdict: Dict[str, Any], res: Dict[str, Any]) -> None:
    await db["devlab_attempts"].insert_one({
        "id": f"att_{uuid.uuid4().hex[:12]}", "user_id": user["id"], "key": key, "at": _now(),
        "passed": verdict["passed_count"], "total": verdict["total"], "all_passed": verdict["all_passed"], "status": res.get("status"),
        "provider": res.get("provider"), "tests": [{"file": t["file"], "name": t["name"], "passed": t["passed"]} for t in res.get("tests", [])],
    })


def _test_response(res, verdict, xp, unlocked, prog, item) -> Dict[str, Any]:
    out = {
        "status": res.get("status"), "tests": res.get("tests", []), "passed": verdict["passed_count"], "total": verdict["total"],
        "all_passed": verdict["all_passed"], "output": res.get("output", ""), "duration_ms": res.get("duration_ms"),
        "provider": res.get("provider"), "isolation": res.get("isolation"), "xp_awarded": xp, "achievements": unlocked,
        "attempts": prog.get("attempts", 0), "item_status": prog.get("status"),
    }
    if prog.get("status") == "completed" and "explanation" in item:
        out["explanation"] = item["explanation"]
        out["solution_files"] = item["solution_files"]
    return out


async def reveal_solution(db: Any, user: Dict[str, Any], tech_id: str, item_id: str) -> Dict[str, Any]:
    ex = _item(_tech(tech_id), "exercise", item_id)
    key = scope_key(tech_id, "exercise", item_id)
    prog = await _get_item_progress(db, user["id"], key)
    if prog.get("status") != "completed" and prog.get("attempts", 0) < 3:
        raise LabError("Make at least 3 test attempts before revealing the solution.", 403)
    if prog.get("status") != "completed":
        prog.update(kind="exercise", tech=tech_id, solution_revealed=True)
        await _save_item_progress(db, prog)
    return {"explanation": ex["explanation"], "solution_files": ex["solution_files"],
            "xp_penalty": prog.get("status") != "completed"}


async def test_milestone(db: Any, user: Dict[str, Any], tech_id: str, project_id: str, files: Dict[str, str],
                         milestone_id: Optional[str]) -> Dict[str, Any]:
    """milestone_id=None runs the FINAL evaluation (every milestone's tests together)."""
    tech = _tech(tech_id)
    pr = _item(tech, "project", project_id)
    files = _clean_files(files)
    await save_workspace(db, user, tech_id, "project", project_id, files)
    pkey = scope_key(tech_id, "project", project_id)
    ms = pr["milestones"]
    final = milestone_id is None
    target = ms if final else [m for m in ms if m["id"] == milestone_id]
    if not target:
        raise NotFoundException("Milestone", str(milestone_id))
    tests: Dict[str, str] = {}
    required: List[str] = []
    for m in target:
        tests.update(m["tests"])
        required += m["required_files"]
    missing = [f for f in dict.fromkeys(required) if not files.get(f, "").strip()]
    res = await run_job(_build_job(tech, pr, files, "test", tests=tests))
    all_tests = list(res.get("tests", []))
    for f in missing:
        all_tests.insert(0, {"file": "structure", "name": f"{f} exists and is not empty", "passed": False, "message": "Create this file (see the recommended structure)."})
    res["tests"] = all_tests
    verdict = _evaluate(res, test_titles_of(tests))
    if missing:
        verdict["all_passed"] = False
    xp = 0
    unlocked: List[Dict[str, str]] = []
    prog_map = await _all_progress(db, user["id"])
    # per-milestone bookkeeping (a final run also credits milestones whose own tests all pass)
    by_file: Dict[str, List[Dict[str, Any]]] = {}
    for t in all_tests:
        by_file.setdefault(t["file"], []).append(t)
    for m in target:
        mfiles = [loader_stem(n) for n in m["tests"]]
        mt = [t for f in mfiles for t in by_file.get(f, [])]
        expected_n = len(test_titles_of(m["tests"]))
        m_ok = res.get("status") in ("passed", "failed") and len(mt) >= expected_n and all(t["passed"] for t in mt) and not any(
            f in m["required_files"] for f in missing)
        mkey = f"{pkey}:{m['id']}"
        mp = prog_map.get(mkey) or await _get_item_progress(db, user["id"], mkey)
        mp.update(kind="milestone", tech=tech_id, attempts=mp.get("attempts", 0) + 1, best_passed=max(mp.get("best_passed", 0), sum(1 for t in mt if t["passed"])), total=expected_n)
        if m_ok and mp.get("status") != "completed":
            mp.update(status="completed", completed_at=_now(), xp_awarded=m["xp"])
            xp += await award_xp(db, user, m["xp"], f"milestone:{mkey}")
        elif mp.get("status") != "completed":
            mp["status"] = "in_progress"
        await _save_item_progress(db, mp)
        prog_map[mkey] = mp
    project_complete = False
    pprog = prog_map.get(pkey) or await _get_item_progress(db, user["id"], pkey)
    pprog.update(kind="project", tech=tech_id, attempts=pprog.get("attempts", 0) + (1 if final else 0))
    if final:
        pprog.update(best_passed=max(pprog.get("best_passed", 0), verdict["passed_count"]), total=verdict["total"])
        all_ms_done = all(prog_map.get(f"{pkey}:{m['id']}", {}).get("status") == "completed" for m in ms)
        if verdict["all_passed"] and all_ms_done and pprog.get("status") != "completed":
            pprog.update(status="completed", completed_at=_now(), xp_awarded=pr["final_xp"])
            xp += await award_xp(db, user, pr["final_xp"], f"project:{pkey}")
            project_complete = True
        elif pprog.get("status") != "completed":
            pprog["status"] = "in_progress"
    elif pprog.get("status") == "not_started":
        pprog["status"] = "in_progress"
    await _save_item_progress(db, pprog)
    await _record_attempt(db, user, pkey if final else f"{pkey}:{milestone_id}", verdict, res)
    if xp:
        unlocked = await _check_achievements(db, user)
    out = _test_response(res, verdict, xp, unlocked, pprog, {})
    out.update(project_complete=project_complete, scope="final" if final else milestone_id,
               milestones={m["id"]: prog_map.get(f"{pkey}:{m['id']}", {}).get("status", "not_started") for m in ms})
    return out


def loader_stem(name: str) -> str:
    base = name.split("/")[-1]
    base = base.rsplit(".", 1)[0]
    return base[5:] if base.startswith("test_") else base


# --------------------------------------------------------------------------- dashboard
async def dashboard(db: Any, user: Dict[str, Any]) -> Dict[str, Any]:
    prog = await _all_progress(db, user["id"])
    techs = loader.load_all()
    cats: Dict[str, Dict[str, Any]] = {}
    for c in CATEGORIES:
        cats[c["id"]] = {**c, "done": 0, "total": 0, "xp_earned": 0, "time_spent_s": 0, "attempts": 0}
    for t in techs.values():
        c = cats.get(t["category"])
        if not c:
            continue
        for ex in t["exercises"].values():
            c["total"] += 1
            p = prog.get(scope_key(t["id"], "exercise", ex["id"]), {})
            c["done"] += p.get("status") == "completed"
            c["xp_earned"] += p.get("xp_awarded", 0)
            c["time_spent_s"] += p.get("time_spent_s", 0)
            c["attempts"] += p.get("attempts", 0)
        for pr in t["projects"].values():
            fs = cats["fullstack"]
            pk = scope_key(t["id"], "project", pr["id"])
            fs["total"] += 1
            fs["done"] += prog.get(pk, {}).get("status") == "completed"
            for m in pr["milestones"]:
                mp = prog.get(f"{pk}:{m['id']}", {})
                fs["xp_earned"] += mp.get("xp_awarded", 0)
                fs["attempts"] += mp.get("attempts", 0)
            fs["xp_earned"] += prog.get(pk, {}).get("xp_awarded", 0)
            fs["time_spent_s"] += prog.get(pk, {}).get("time_spent_s", 0)
    for d in [d for d in prog.values() if d.get("kind") == "db"]:
        c = cats["database"]
        c["done"] += d.get("status") == "completed"
        c["xp_earned"] += d.get("xp_awarded", 0)
        c["attempts"] += d.get("attempts", 0)
    try:
        from app.devlabs.mongo_lab import CHALLENGES

        cats["database"]["total"] = len(CHALLENGES)
    except Exception:
        pass
    try:
        cats["dsa"]["total"] = await db["coding_problems"].count_documents({})
        solved = (await db["user_progress"].find_one({"user_id": user["id"]}) or {}).get("solved_problem_ids", [])
        cats["dsa"]["done"] = len(solved)
    except Exception:
        pass
    stats = _stats(prog)
    skills = set()
    for t in techs.values():
        for m in t["roadmap"]:
            ids = [e for e in m.get("exercise_ids", []) if e in t["exercises"]]
            if ids and all(prog.get(scope_key(t["id"], "exercise", e), {}).get("status") == "completed" for e in ids):
                skills.update(m.get("skills", []))
    attempts = await db["devlab_attempts"].find({"user_id": user["id"]}).sort("at", -1).limit(8).to_list(length=8)
    ach = await db["devlab_achievements"].find({"user_id": user["id"]}).to_list(length=100)
    fresh = await db["users"].find_one({"id": user["id"]}) or user
    return {
        "xp": fresh.get("xp", 0), "level": fresh.get("level", 1), "next_level_xp": fresh.get("level", 1) * LEVEL_XP,
        "categories": list(cats.values()), "stats": stats,
        "totals": {
            "tests_passed": sum(d.get("best_passed", 0) for d in prog.values() if d.get("kind") in ("exercise", "milestone")),
            "attempts": sum(d.get("attempts", 0) for d in prog.values()),
            "time_spent_s": sum(d.get("time_spent_s", 0) for d in prog.values()),
        },
        "skills": sorted(skills),
        "recent_attempts": [{"key": a["key"], "at": a["at"], "passed": a["passed"], "total": a["total"], "all_passed": a["all_passed"]} for a in attempts],
        "achievements": [{"code": a["code"], "title": a["title"], "description": a["description"], "unlocked_at": a["unlocked_at"]} for a in ach],
        "all_achievements": [{"code": c, "title": t, "description": d, "unlocked": any(a["code"] == c for a in ach)} for c, t, d, _ in ACHIEVEMENTS],
    }
