"""Canonical mistake taxonomy, concept mapping, and deterministic error classification.

Grouping similar errors into canonical categories ensures repeated mistakes
(e.g., multiple missing `await` errors across different challenges) accumulate
under the same weakness category in the student's learning profile.
"""
from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Tuple

TECHNOLOGIES: Dict[str, Dict[str, Any]] = {
    "node-express": {
        "id": "node-express",
        "label": "Node.js + Express",
        "short": "Node / Express",
        "lab_category": "backend",
        "runtime": "node",
        "monaco_language": "javascript",
        "accent": "#4ade80",
        "entry": "server.js",
        "concepts": [
            "async_await",
            "routing_and_status_codes",
            "response_handling",
            "request_params_and_body",
            "middleware_error_handling",
            "rest_crud_logic",
            "authentication_and_authorization",
            "concurrency_and_race_conditions",
        ],
        "topics": [
            {"id": "async_await", "label": "Async/Await & Promises"},
            {"id": "rest_apis", "label": "REST APIs & Status Codes"},
            {"id": "crud_operations", "label": "CRUD Operations"},
            {"id": "middleware", "label": "Middleware & Error Handling"},
            {"id": "authentication", "label": "Authentication & Authorization"},
            {"id": "request_validation", "label": "Request Parsing & Validation"},
            {"id": "concurrency", "label": "Concurrency & Race Conditions"},
        ],
    },
    "python-fastapi": {
        "id": "python-fastapi",
        "label": "Python + FastAPI",
        "short": "Python / FastAPI",
        "lab_category": "backend",
        "runtime": "python",
        "monaco_language": "python",
        "accent": "#38bdf8",
        "entry": "uvicorn:app.main:app",
        "concepts": [
            "routing_and_status_codes",
            "pydantic_validation",
            "dependency_injection",
            "async_functions",
            "error_handling",
            "authentication_and_authorization",
            "pagination_and_edge_cases",
        ],
        "topics": [
            {"id": "rest_apis", "label": "REST APIs & Status Codes"},
            {"id": "crud_operations", "label": "CRUD Operations"},
            {"id": "pydantic_validation", "label": "Pydantic Request Validation"},
            {"id": "dependency_injection", "label": "Dependency Injection"},
            {"id": "async_await", "label": "Async/Await Coroutines"},
            {"id": "authentication", "label": "Authentication & Authorization"},
            {"id": "pagination_edge_cases", "label": "Pagination & Edge Cases"},
        ],
    },
    "mongodb": {
        "id": "mongodb",
        "label": "Database Lab (MongoDB)",
        "short": "MongoDB",
        "lab_category": "database",
        "runtime": "mongodb",
        "monaco_language": "javascript",
        "accent": "#f59e0b",
        "entry": "query.mongodb.js",
        "concepts": [
            "query_filters",
            "projection_and_sorting",
            "aggregation_pipelines",
            "update_operations",
            "indexing_and_optimization",
        ],
        "topics": [
            {"id": "query_filters", "label": "Query Filtering & Operators"},
            {"id": "projection_sorting", "label": "Projection & Sorting"},
            {"id": "database_aggregation", "label": "Database Aggregation Pipelines"},
            {"id": "crud_operations", "label": "Update & Write Operations"},
            {"id": "indexing", "label": "Indexing & ESR Optimization"},
        ],
    },
}

DIFFICULTY_ORDER = ["beginner", "intermediate", "advanced"]

MISTAKE_CATEGORIES: Dict[str, Dict[str, Any]] = {
    "async_await_misuse": {
        "label": "Async/Await & Promise Misuse",
        "concept": "async_await",
        "description": "Missing await on async operations, returning unresolved Promises/coroutines, or unhandled promise rejections.",
        "related_concepts": ["Promises", "async/await", "Event Loop", "Error propagation in async functions"],
    },
    "wrong_http_status": {
        "label": "Incorrect HTTP Status Codes",
        "concept": "routing_and_status_codes",
        "description": "Returning 200 instead of 201/204/400/401/403/404/409, or omitting status_code on FastAPI/Express routes.",
        "related_concepts": ["REST Semantics", "HTTP Status Codes", "Express res.status()", "FastAPI status_code"],
    },
    "missing_response_return": {
        "label": "Missing Return / Double Response",
        "concept": "response_handling",
        "description": "Forgetting to return after sending an error response (causing ERR_HTTP_HEADERS_SENT) or omitting a return statement.",
        "related_concepts": ["Control Flow", "Early Returns", "Express Response Lifecycle"],
    },
    "req_params_vs_body": {
        "label": "Request Params / Query / Body Confusion",
        "concept": "request_params_and_body",
        "description": "Reading from req.params instead of req.body or req.query, or mismatching path/query parameter names.",
        "related_concepts": ["HTTP Request Anatomy", "req.params vs req.body", "express.json() middleware"],
    },
    "middleware_error_handling": {
        "label": "Middleware & Error Handling",
        "concept": "middleware_error_handling",
        "description": "Missing next(err) in async middleware, wrong 4-argument Express error handler signature, or unhandled exceptions.",
        "related_concepts": ["Express Middleware Chain", "next(err)", "FastAPI HTTPException"],
    },
    "pydantic_validation_error": {
        "label": "Pydantic Schema & Request Validation",
        "concept": "pydantic_validation",
        "description": "Incorrect Pydantic field types, missing constraints (gt/min_length), or wrong field aliases/validators.",
        "related_concepts": ["Pydantic BaseModel", "Field constraints", "FastAPI 422 Validation"],
    },
    "dependency_injection_error": {
        "label": "FastAPI Dependency Injection Misuse",
        "concept": "dependency_injection",
        "description": "Calling a dependency function directly instead of wrapping it with Depends(...), or incorrect header/auth dependency.",
        "related_concepts": ["FastAPI Depends()", "Header extraction", "Reusable dependencies"],
    },
    "auth_authorization_bug": {
        "label": "Authentication & Authorization Logic Bug",
        "concept": "authentication_and_authorization",
        "description": "Broken token verification, inverted role/ownership check, or returning 401 vs 403 incorrectly.",
        "related_concepts": ["JWT Verification", "RBAC", "401 Unauthorized vs 403 Forbidden"],
    },
    "race_condition_concurrency": {
        "label": "Concurrency & State Mutation Bug",
        "concept": "concurrency_and_race_conditions",
        "description": "Check-then-act race conditions across await boundaries or non-atomic inventory/balance updates.",
        "related_concepts": ["Async Interleaving", "Atomic Updates", "Per-resource Locking"],
    },
    "mongodb_query_filter": {
        "label": "MongoDB Query Filter Mistake",
        "concept": "query_filters",
        "description": "Incorrect comparison operators ($gt/$gte/$lt/$in/$ne), wrong field names, or missing filter conditions.",
        "related_concepts": ["MongoDB Comparison Operators", "Boolean Filters", "Nested Fields"],
    },
    "mongodb_projection_sort": {
        "label": "MongoDB Projection & Sorting Mistake",
        "concept": "projection_and_sorting",
        "description": "Wrong sort direction (1 vs -1), mixing inclusion/exclusion in projection, or missing limit/skip.",
        "related_concepts": ["Projection", "Cursor .sort() and .limit()", "_id exclusion"],
    },
    "mongodb_aggregation_pipeline": {
        "label": "MongoDB Aggregation Pipeline Mistake",
        "concept": "aggregation_pipelines",
        "description": "Wrong stage order ($match before $group), missing $ prefix on field paths, or incorrect accumulator ($sum/$avg).",
        "related_concepts": ["Aggregation Stages", "$match / $group / $sort", "Field Path Expressions ($field)"],
    },
    "mongodb_update_operator": {
        "label": "MongoDB Update Operator Mistake",
        "concept": "update_operations",
        "description": "Missing $set/$inc/$mul/$push operator, or using updateOne instead of updateMany.",
        "related_concepts": ["Update Operators ($set, $inc, $mul)", "updateOne vs updateMany"],
    },
    "mongodb_indexing": {
        "label": "MongoDB Indexing Mistake",
        "concept": "indexing_and_optimization",
        "description": "Wrong compound index field order (ESR rule: Equality, Sort, Range) or missing { unique: true } option.",
        "related_concepts": ["Compound Indexes", "ESR Rule", "Unique Indexes"],
    },
    "logic_or_edge_case": {
        "label": "Logic & Edge-Case Handling",
        "concept": "pagination_and_edge_cases",
        "description": "Off-by-one boundary error, wrong boolean condition, or failing to handle empty/missing inputs.",
        "related_concepts": ["Boundary Conditions", "Defensive Programming", "CRUD Edge Cases"],
    },
    "syntax_or_runtime_error": {
        "label": "Syntax / Startup / Runtime Error",
        "concept": "routing_and_status_codes",
        "description": "Syntax error, ReferenceError/NameError/ImportError, or server failed to start.",
        "related_concepts": ["Syntax Validation", "Module Imports", "Runtime Tracebacks"],
    },
}


def normalize_category(raw: Optional[str], fallback: str = "logic_or_edge_case") -> str:
    if not raw:
        return fallback
    key = re.sub(r"[^a-z0-9_]+", "_", raw.strip().lower()).strip("_")
    if key in MISTAKE_CATEGORIES:
        return key
    # Fuzzy match common aliases from LLM responses
    alias_map = {
        "async": "async_await_misuse",
        "promise": "async_await_misuse",
        "await": "async_await_misuse",
        "coroutine": "async_await_misuse",
        "status_code": "wrong_http_status",
        "http_status": "wrong_http_status",
        "return": "missing_response_return",
        "headers_sent": "missing_response_return",
        "params": "req_params_vs_body",
        "body": "req_params_vs_body",
        "middleware": "middleware_error_handling",
        "error_handling": "middleware_error_handling",
        "pydantic": "pydantic_validation_error",
        "validation": "pydantic_validation_error",
        "depends": "dependency_injection_error",
        "dependency": "dependency_injection_error",
        "auth": "auth_authorization_bug",
        "jwt": "auth_authorization_bug",
        "race": "race_condition_concurrency",
        "concurren": "race_condition_concurrency",
        "filter": "mongodb_query_filter",
        "projection": "mongodb_projection_sort",
        "sort": "mongodb_projection_sort",
        "aggregat": "mongodb_aggregation_pipeline",
        "pipeline": "mongodb_aggregation_pipeline",
        "update": "mongodb_update_operator",
        "index": "mongodb_indexing",
        "syntax": "syntax_or_runtime_error",
        "runtime": "syntax_or_runtime_error",
    }
    for token, cat in alias_map.items():
        if token in key:
            return cat
    return fallback


CATEGORY_SEVERITY: Dict[str, str] = {
    "async_await_misuse": "high",
    "wrong_http_status": "medium",
    "missing_response_return": "high",
    "req_params_vs_body": "medium",
    "middleware_error_handling": "high",
    "pydantic_validation_error": "medium",
    "dependency_injection_error": "medium",
    "auth_authorization_bug": "high",
    "race_condition_concurrency": "high",
    "mongodb_query_filter": "medium",
    "mongodb_projection_sort": "low",
    "mongodb_aggregation_pipeline": "high",
    "mongodb_update_operator": "medium",
    "mongodb_indexing": "medium",
    "logic_or_edge_case": "medium",
    "syntax_or_runtime_error": "high",
}


def category_meta(category: str) -> Dict[str, Any]:
    cat = normalize_category(category)
    return {
        "id": cat,
        "severity": CATEGORY_SEVERITY.get(cat, "medium"),
        **MISTAKE_CATEGORIES[cat],
    }


def make_normalized_mistake(
    *,
    category: str,
    technology: str,
    fixed: bool,
    concept: Optional[str] = None,
    severity: Optional[str] = None,
    bug_id: Optional[str] = None,
    title: Optional[str] = None,
    evidence: str = "",
) -> Dict[str, Any]:
    """Create a canonical normalized mistake record for storage and analytics."""
    cat = normalize_category(category)
    meta = category_meta(cat)
    return {
        "bug_id": bug_id or cat,
        "title": title or meta["label"],
        "category": cat,
        "label": meta["label"],
        "concept": concept or meta["concept"],
        "technology": technology,
        "severity": severity or meta["severity"],
        "fixed": bool(fixed),
        "evidence": evidence[:300],
    }


def classify_mistake_heuristic(
    technology: str,
    challenge_mistake_category: str,
    challenge_concept: str,
    error_output: str,
    failed_tests: List[Dict[str, Any]],
    submitted_files: Dict[str, str],
) -> Tuple[str, str]:
    """Deterministically classify a failed submission into (mistake_category, concept_involved)."""
    combined_err = (error_output or "") + "\n" + "\n".join(
        f"{t.get('name', '')}: {t.get('message', '')}" for t in failed_tests
    )
    low = combined_err.lower()
    code_blob = "\n".join(submitted_files.values())

    # 1. Startup / syntax / import crash
    if any(tok in low for tok in ("syntaxerror", "indentationerror", "referenceerror", "nameerror", "importerror", "modulenotfounderror", "server did not start", "startup")):
        return "syntax_or_runtime_error", challenge_concept

    # 2. Express / JS specific signals
    if technology == "node-express":
        if "err_http_headers_sent" in low or "cannot set headers after they are sent" in low:
            return "missing_response_return", "response_handling"
        if "promise" in low or "[object promise]" in low or "is not iterable" in low or "await" in low:
            return "async_await_misuse", "async_await"
        if "race" in low or "stock" in low and "negative" in low:
            return "race_condition_concurrency", "concurrency_and_race_conditions"
        if any(tok in low for tok in ("401", "403", "unauthorized", "forbidden", "token", "role", "admin")):
            if challenge_mistake_category == "auth_authorization_bug":
                return "auth_authorization_bug", "authentication_and_authorization"
        if any(tok in low for tok in ("expected 201", "expected 204", "expected 404", "expected 400", "status")):
            if challenge_mistake_category == "wrong_http_status":
                return "wrong_http_status", "routing_and_status_codes"
        if "req.params" in code_blob and "req.body" not in code_blob and challenge_mistake_category == "req_params_vs_body":
            return "req_params_vs_body", "request_params_and_body"

    # 3. Python + FastAPI signals
    if technology == "python-fastapi":
        if "coroutine" in low or "was never awaited" in low or "object is not" in low and "coroutine" in low:
            return "async_await_misuse", "async_functions"
        if "422" in low or "validationerror" in low or "pydantic" in low:
            return "pydantic_validation_error", "pydantic_validation"
        if "depends" in low or "x-api-key" in low or "missing" in low and "header" in low:
            if challenge_mistake_category == "dependency_injection_error":
                return "dependency_injection_error", "dependency_injection"
        if any(tok in low for tok in ("401", "403", "unauthorized", "forbidden")):
            if challenge_mistake_category == "auth_authorization_bug":
                return "auth_authorization_bug", "authentication_and_authorization"

    # 4. MongoDB signals
    if technology == "mongodb":
        if "index" in low or "createindex" in code_blob.lower():
            return "mongodb_indexing", "indexing_and_optimization"
        if "aggregate" in code_blob.lower() or "pipeline" in low:
            return "mongodb_aggregation_pipeline", "aggregation_pipelines"
        if any(op in code_blob.lower() for op in ("updateone", "updatemany", "$set", "$inc", "$mul")):
            return "mongodb_update_operator", "update_operations"
        if "sort" in code_blob.lower() or "projection" in low:
            if challenge_mistake_category == "mongodb_projection_sort":
                return "mongodb_projection_sort", "projection_and_sorting"
        return normalize_category(challenge_mistake_category, "mongodb_query_filter"), challenge_concept

    # Default to the challenge's primary mistake category & concept
    cat = normalize_category(challenge_mistake_category, "logic_or_edge_case")
    return cat, challenge_concept or MISTAKE_CATEGORIES[cat]["concept"]
