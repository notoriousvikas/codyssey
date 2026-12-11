"""Chooses where a lab job executes.

  * needs MongoDB            -> local lab sandbox (hosted sandboxes have no MongoDB)
  * otherwise, key configured -> hosted OnlineCompiler.io (real isolation, nothing to operate)
  * otherwise                 -> local lab sandbox
"""
from __future__ import annotations

from typing import Any, Dict

from app.core.config import settings
from app.devlabs.remote import run_job_remote
from app.services import online_compiler as oc
from app.services.sandbox_client import sandbox_client


def provider_for(job: Dict[str, Any]) -> str:
    pref = settings.EXECUTION_PROVIDER.lower()
    if job.get("needs_mongo"):
        return "local"
    if pref == "local":
        return "local"
    if pref == "onlinecompiler" or (pref == "auto" and oc.configured()):
        return "onlinecompiler"
    return "local"


async def run_job(job: Dict[str, Any]) -> Dict[str, Any]:
    provider = provider_for(job)
    if provider == "onlinecompiler":
        result = await run_job_remote(job)
    else:
        result = await sandbox_client.run_project(job)
        result.setdefault("isolation", result.get("isolation", "local-sandbox"))
        result["isolation"] = f"local-sandbox ({result['isolation']})"
    result["provider"] = provider
    result["passed"] = sum(1 for t in result.get("tests", []) if t.get("passed"))
    result["total"] = len(result.get("tests", []))
    return result
