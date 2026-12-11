"""Pydantic request schemas for the Adaptive Debugging API."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class SaveDebugWorkspaceRequest(BaseModel):
    files: Dict[str, str] = Field(..., min_length=1)


class RunDebugCodeRequest(BaseModel):
    files: Dict[str, str] = Field(..., min_length=1)
    requests: List[Dict[str, Any]] = Field(default_factory=list)


class SubmitDebugSolutionRequest(BaseModel):
    files: Dict[str, str] = Field(..., min_length=1)


class ProgressiveHintRequest(BaseModel):
    files: Dict[str, str] = Field(..., min_length=1)
    level: Optional[int] = Field(default=None, ge=1, le=4)
    last_error: str = Field(default="", max_length=4000)


class ExplainErrorRequest(BaseModel):
    files: Dict[str, str] = Field(..., min_length=1)
    error_output: str = Field(default="", max_length=4000)
    failed_tests: List[Dict[str, Any]] = Field(default_factory=list)


class GenerateAdaptiveChallengeRequest(BaseModel):
    technology: Literal["node-express", "python-fastapi", "mongodb"]
    topic: Optional[str] = Field(default=None, max_length=80)
    difficulty: Optional[Literal["beginner", "intermediate", "advanced"]] = None
    focus_concept: Optional[str] = Field(default=None, max_length=80)
    force_new: bool = False
