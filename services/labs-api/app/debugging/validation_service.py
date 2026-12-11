"""Challenge Validation Service for AI-Generated Debugging Challenges.

Groq-generated code and expected outputs are NEVER trusted automatically.
Before any challenge can be published:
1. Validate project structure & file paths.
2. Validate supported dependencies/imports for the target runtime.
3. Confirm starter code != reference solution.
4. Execute hidden test suite against buggy starter -> MUST FAIL.
5. Execute hidden test suite against reference solution -> MUST PASS 100% (>= 1 test).
"""
from __future__ import annotations

import re
import uuid
from typing import Any, Dict, List, Set, Tuple

from app.debugging import evaluator, store
from app.debugging.taxonomy import TECHNOLOGIES

_ALLOWED_NODE_PACKAGES: Set[str] = {
    "express",
    "jsonwebtoken",
    "bcrypt",
    "bcryptjs",
    # Node built-ins
    "assert",
    "buffer",
    "crypto",
    "events",
    "fs",
    "http",
    "https",
    "net",
    "os",
    "path",
    "querystring",
    "stream",
    "timers",
    "url",
    "util",
    "node:assert",
    "node:crypto",
    "node:fs",
    "node:http",
    "node:path",
    "node:url",
    "node:util",
}

_ALLOWED_PYTHON_THIRD_PARTY: Set[str] = {
    "fastapi",
    "pydantic",
    "starlette",
    "httpx",
    "pytest",
    "jwt",
    "typing_extensions",
    "app",
    # Common Python stdlib modules
    "asyncio",
    "collections",
    "copy",
    "dataclasses",
    "datetime",
    "decimal",
    "enum",
    "functools",
    "hashlib",
    "hmac",
    "itertools",
    "json",
    "math",
    "os",
    "re",
    "secrets",
    "sqlite3",
    "string",
    "sys",
    "time",
    "typing",
    "uuid",
}

_MONGO_COLLECTIONS = {"users", "products", "orders", "courses"}


def validate_project_structure(candidate: Dict[str, Any]) -> Tuple[bool, List[str]]:
    """Validate required fields, file paths, entry points, and non-trivial differences."""
    reasons: List[str] = []
    tech = candidate.get("technology")
    if tech not in TECHNOLOGIES:
        return False, [f"Unsupported technology: {tech}"]

    starter = candidate.get("starter_files") or {}
    solution = candidate.get("solution_files") or {}
    if not starter or not solution:
        return False, ["Both starter_files and solution_files must be non-empty."]

    try:
        starter_clean = evaluator.clean_files(starter)
        solution_clean = evaluator.clean_files(solution)
    except evaluator.DebuggingValidationError as exc:
        return False, [f"Invalid file structure: {exc.detail}"]

    if evaluator.is_unchanged_from_starter(starter_clean, solution_clean):
        reasons.append("Starter files and reference solution files are identical.")

    if tech == "node-express":
        if "server.js" not in starter_clean or "server.js" not in solution_clean:
            reasons.append("Node.js + Express challenges must include `server.js` in both starter and solution.")
        if not (candidate.get("hidden_tests") or {}):
            reasons.append("Node.js + Express challenges must include hidden_tests.")
    elif tech == "python-fastapi":
        if "app/main.py" not in starter_clean or "app/main.py" not in solution_clean:
            reasons.append("Python + FastAPI challenges must include `app/main.py` in both starter and solution.")
        if not (candidate.get("hidden_tests") or {}):
            reasons.append("Python + FastAPI challenges must include hidden_tests.")
    elif tech == "mongodb":
        if not any(k.endswith(".js") or k.endswith(".mongodb") for k in starter_clean):
            reasons.append("MongoDB challenges must include `query.mongodb.js`.")
        mongo_eval = candidate.get("mongo_eval") or {}
        if not mongo_eval.get("reference_query"):
            reasons.append("MongoDB challenges must include mongo_eval.reference_query.")
        if mongo_eval.get("collection") not in _MONGO_COLLECTIONS:
            reasons.append(f"MongoDB collection must be one of {sorted(_MONGO_COLLECTIONS)}.")

    hints = candidate.get("progressive_hints") or []
    if len(hints) != 4:
        reasons.append("Challenge must provide exactly 4 progressive hints.")

    return len(reasons) == 0, reasons


def validate_supported_dependencies(candidate: Dict[str, Any]) -> Tuple[bool, List[str]]:
    """Reject candidates that import unavailable third-party libraries."""
    reasons: List[str] = []
    tech = candidate.get("technology")
    all_files: Dict[str, str] = {}
    all_files.update(candidate.get("starter_files") or {})
    all_files.update(candidate.get("solution_files") or {})
    all_files.update(candidate.get("hidden_tests") or {})

    if tech == "node-express":
        req_pat = re.compile(r"""require\s*\(\s*['"]([^'"]+)['"]\s*\)""")
        imp_pat = re.compile(r"""from\s+['"]([^'"]+)['"]""")
        for fname, src in all_files.items():
            for pkg in req_pat.findall(src) + imp_pat.findall(src):
                if pkg.startswith("."):
                    continue
                root = pkg.split("/")[0]
                if pkg not in _ALLOWED_NODE_PACKAGES and root not in _ALLOWED_NODE_PACKAGES:
                    reasons.append(f"Unsupported Node dependency `{pkg}` in `{fname}`.")
    elif tech == "python-fastapi":
        imp_pat = re.compile(r"^\s*(?:from|import)\s+([a-zA-Z_][a-zA-Z0-9_]*)", re.M)
        local_roots = {
            p.split("/")[0].replace(".py", "") for p in all_files.keys()
        }
        for fname, src in all_files.items():
            for mod in imp_pat.findall(src):
                if mod not in _ALLOWED_PYTHON_THIRD_PARTY and mod not in local_roots:
                    reasons.append(f"Unsupported Python import `{mod}` in `{fname}`.")
    elif tech == "mongodb":
        for fname, src in (candidate.get("solution_files") or {}).items():
            if not re.search(r"\bdb\.(users|products|orders|courses)\.", src):
                reasons.append(f"MongoDB query in `{fname}` must target one of users/products/orders/courses.")

    return len(reasons) == 0, reasons


async def validate_challenge_candidate(
    candidate: Dict[str, Any],
    verifier_user_id: str | None = None,
) -> Dict[str, Any]:
    """Full validation pipeline: structure + dependencies + dual-execution test gate."""
    reasons: List[str] = []

    struct_ok, struct_reasons = validate_project_structure(candidate)
    if not struct_ok:
        return {
            "valid": False,
            "stage": "structure",
            "reasons": struct_reasons,
            "evaluation_metadata": {},
        }

    dep_ok, dep_reasons = validate_supported_dependencies(candidate)
    if not dep_ok:
        return {
            "valid": False,
            "stage": "dependencies",
            "reasons": dep_reasons,
            "evaluation_metadata": {},
        }

    uid = verifier_user_id or f"verifier_{uuid.uuid4().hex[:8]}"
    try:
        starter_res = await evaluator.evaluate_challenge_submission(
            candidate, candidate["starter_files"], uid
        )
        if starter_res.get("all_passed"):
            reasons.append("Buggy starter code unexpectedly passed all hidden tests.")
            return {
                "valid": False,
                "stage": "starter_execution",
                "reasons": reasons,
                "evaluation_metadata": {"starter_passed": starter_res.get("passed", 0)},
            }

        sol_res = await evaluator.evaluate_challenge_submission(
            candidate, candidate["solution_files"], uid
        )
        if not sol_res.get("all_passed") or sol_res.get("total", 0) < 1:
            failed_msgs = "; ".join(
                f"{t.get('name')}: {t.get('message')}"
                for t in (sol_res.get("failed_tests") or [])[:3]
            )
            reasons.append(
                f"Reference solution failed hidden tests ({sol_res.get('passed', 0)}/{sol_res.get('total', 0)}): "
                f"{failed_msgs or sol_res.get('output', '')[:300]}"
            )
            return {
                "valid": False,
                "stage": "solution_execution",
                "reasons": reasons,
                "evaluation_metadata": {
                    "solution_passed": sol_res.get("passed", 0),
                    "total_tests": sol_res.get("total", 0),
                },
            }

        return {
            "valid": True,
            "stage": "verified",
            "reasons": [],
            "evaluation_metadata": {
                "verified_at": store.utc_now().isoformat(),
                "provider": sol_res.get("provider", "unknown"),
                "isolation": sol_res.get("isolation", "sandbox"),
                "total_tests": sol_res.get("total", 0),
                "starter_passed_tests": starter_res.get("passed", 0),
                "solution_passed_tests": sol_res.get("passed", 0),
                "starter_failed_as_expected": True,
                "solution_passed_as_expected": True,
            },
        }
    except Exception as exc:
        return {
            "valid": False,
            "stage": "execution_exception",
            "reasons": [f"Verification execution error: {exc}"],
            "evaluation_metadata": {},
        }
