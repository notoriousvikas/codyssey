"""Loads Labs content (technologies, roadmaps, lessons, exercises, projects) from disk.

Content is plain files so it can be authored, diffed and verified like source code:

    content/<tech>/tech.json            technology metadata (runtime, language, accent colour...)
    content/<tech>/roadmap.json         ordered learning modules
    content/<tech>/lessons/<id>.md      lesson body for a module
    content/<tech>/exercises/<id>/      exercise.json, statement.md, explanation.md,
                                        starter/**, solution/**, tests/*.js, hidden/**
    content/<tech>/projects/<id>/       project.json, starter/**, solution/**, tests/*.js
    content/_shared/tests/*.js          HTTP-contract tests reused by several technologies

Adding a new backend technology = adding a directory. Nothing else needs to change.
"""
from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional

CONTENT_DIR = Path(__file__).parent / "content"
SHARED_TESTS = CONTENT_DIR / "_shared" / "tests"

_TEST_NAME_RE = re.compile(r"""\btest\(\s*(['"`])(.+?)\1""")


def _read_tree(root: Path) -> Dict[str, str]:
    files: Dict[str, str] = {}
    if not root.exists():
        return files
    for p in sorted(root.rglob("*")):
        if p.is_file():
            files[p.relative_to(root).as_posix()] = p.read_text(encoding="utf-8-sig")
    return files


def _read(p: Path, default: str = "") -> str:
    return p.read_text(encoding="utf-8-sig") if p.exists() else default


def _load_tests(names: List[str], local_dir: Path) -> Dict[str, str]:
    out: Dict[str, str] = {}
    for n in names:
        if n.startswith("@shared/"):
            src = SHARED_TESTS / n[len("@shared/"):]
            key = n[len("@shared/"):]
        else:
            src = local_dir / n
            key = n
        out[Path(key).name] = src.read_text(encoding="utf-8-sig")
    return out


def test_titles(tests: Dict[str, str], only: Optional[List[str]] = None) -> List[Dict[str, str]]:
    titles: List[Dict[str, str]] = []
    for fname, src in sorted(tests.items()):
        stem = fname[:-3] if fname.endswith(".js") else fname
        if only and stem not in only:
            continue
        for m in _TEST_NAME_RE.finditer(src):
            titles.append({"file": stem, "name": m.group(2)})
    return titles


def _load_exercise(tech_dir: Path, ex_dir: Path) -> Dict[str, Any]:
    meta = json.loads((ex_dir / "exercise.json").read_text(encoding="utf-8-sig"))
    meta["statement"] = _read(ex_dir / "statement.md")
    meta["explanation"] = _read(ex_dir / "explanation.md")
    meta["starter_files"] = _read_tree(ex_dir / "starter")
    meta["solution_files"] = _read_tree(ex_dir / "solution")
    meta["hidden_files"] = _read_tree(ex_dir / "hidden")
    meta["tests"] = _load_tests(meta.get("tests", []), ex_dir / "tests")
    meta.setdefault("kind", "server")
    meta.setdefault("needs_mongo", False)
    meta.setdefault("hints", [])
    meta.setdefault("requirements", [])
    meta.setdefault("skills", [])
    meta.setdefault("required_files", [])
    meta.setdefault("minutes", 20)
    return meta


def _load_project(tech_dir: Path, pr_dir: Path) -> Dict[str, Any]:
    meta = json.loads((pr_dir / "project.json").read_text(encoding="utf-8-sig"))
    meta["starter_files"] = _read_tree(pr_dir / "starter")
    meta["solution_files"] = _read_tree(pr_dir / "solution")
    meta["hidden_files"] = _read_tree(pr_dir / "hidden")
    meta.setdefault("needs_mongo", False)
    meta.setdefault("kind", "server")
    for m in meta["milestones"]:
        m["tests"] = _load_tests(m.get("tests", []), pr_dir / "tests")
        m.setdefault("tasks", [])
        m.setdefault("required_files", [])
    return meta


@lru_cache(maxsize=1)
def load_all() -> Dict[str, Dict[str, Any]]:
    techs: Dict[str, Dict[str, Any]] = {}
    if not CONTENT_DIR.exists():
        return techs
    for tech_dir in sorted(p for p in CONTENT_DIR.iterdir() if p.is_dir() and not p.name.startswith("_")):
        tfile = tech_dir / "tech.json"
        if not tfile.exists():
            continue
        tech = json.loads(tfile.read_text(encoding="utf-8-sig"))
        tech["roadmap"] = json.loads(_read(tech_dir / "roadmap.json", "[]"))
        for module in tech["roadmap"]:
            module["lesson"] = _read(tech_dir / "lessons" / f"{module['id']}.md")
        tech["exercises"] = {}
        ex_root = tech_dir / "exercises"
        if ex_root.exists():
            for ex_dir in sorted(p for p in ex_root.iterdir() if (p / "exercise.json").exists()):
                ex = _load_exercise(tech_dir, ex_dir)
                tech["exercises"][ex["id"]] = ex
        tech["projects"] = {}
        pr_root = tech_dir / "projects"
        if pr_root.exists():
            for pr_dir in sorted(p for p in pr_root.iterdir() if (p / "project.json").exists()):
                pr = _load_project(tech_dir, pr_dir)
                tech["projects"][pr["id"]] = pr
        techs[tech["id"]] = tech
    return techs


def get_tech(tech_id: str) -> Optional[Dict[str, Any]]:
    return load_all().get(tech_id)


def reload_content() -> None:
    load_all.cache_clear()
