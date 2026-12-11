"""Server-side Groq AI client for the Adaptive Debugging Mentor & Challenge Generator.

- Reads `GROQ_API_KEY` strictly from backend `settings` (never exposed to the browser).
- Uses `httpx.AsyncClient` with timeouts and retry/model fallback.
- Provides `chat_text` and `chat_json` helpers that gracefully return `None` when
  Groq is unconfigured or unreachable so callers can apply safe deterministic fallbacks.
"""
from __future__ import annotations

import json
import re
from typing import Any, Dict, List, Optional

import httpx

from app.core.config import settings

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
DEFAULT_MODELS = [
    "openai/gpt-oss-120b",
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-20b",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
]


def is_configured() -> bool:
    return bool(settings.GROQ_API_KEY and settings.GROQ_API_KEY.strip())


async def chat_completion(
    messages: List[Dict[str, str]],
    *,
    temperature: float = 0.35,
    max_tokens: int = 900,
    json_mode: bool = False,
    timeout: float = 25.0,
) -> Optional[str]:
    """Call Groq chat completions API; returns assistant text or None on failure."""
    if not is_configured():
        return None

    headers = {
        "Authorization": f"Bearer {settings.GROQ_API_KEY.strip()}",
        "Content-Type": "application/json",
    }

    models_to_try: List[str] = []
    if settings.GROQ_MODEL and settings.GROQ_MODEL.strip():
        models_to_try.append(settings.GROQ_MODEL.strip())
    for m in DEFAULT_MODELS:
        if m not in models_to_try:
            models_to_try.append(m)

    for model in models_to_try:
        payload: Dict[str, Any] = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        if json_mode:
            payload["response_format"] = {"type": "json_object"}

        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                resp = await client.post(GROQ_API_URL, json=payload, headers=headers)
            if resp.status_code == 200:
                data = resp.json()
                content = (
                    data.get("choices", [{}])[0]
                    .get("message", {})
                    .get("content", "")
                )
                if content and content.strip():
                    return content.strip()
            if resp.status_code in (404, 429, 500, 502, 503, 504):
                continue
            # Non-retryable client error (e.g., invalid key / bad request)
            return None
        except httpx.HTTPError:
            continue
        except Exception:
            return None
    return None


def _extract_json_object(raw: str) -> Optional[Dict[str, Any]]:
    if not raw:
        return None
    text = raw.strip()
    # Strip markdown fences if present
    fence = re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, re.S)
    if fence:
        text = fence.group(1)
    try:
        parsed = json.loads(text)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end > start:
            try:
                parsed = json.loads(text[start : end + 1])
                return parsed if isinstance(parsed, dict) else None
            except json.JSONDecodeError:
                return None
    return None


async def chat_json(
    messages: List[Dict[str, str]],
    *,
    temperature: float = 0.4,
    max_tokens: int = 2400,
    timeout: float = 35.0,
) -> Optional[Dict[str, Any]]:
    raw = await chat_completion(
        messages,
        temperature=temperature,
        max_tokens=max_tokens,
        json_mode=True,
        timeout=timeout,
    )
    if not raw:
        return None
    return _extract_json_object(raw)


def sanitize_hint_no_full_solution(
    hint: str,
    level: int,
    solution_files: Dict[str, str],
) -> str:
    """Guardrail: prevent AI hints from accidentally leaking complete solution code."""
    text = (hint or "").strip()
    if not text:
        return text

    # Levels 1-3 should never include large multi-line code blocks
    if level <= 3:
        text = re.sub(r"```[\s\S]*?```", "[code omitted — try applying the concept yourself]", text)
    else:
        # Level 4 allows a small code clue (<= 6 lines); truncate anything larger
        def _clamp_block(match: re.Match[str]) -> str:
            block = match.group(1)
            lines = [ln for ln in block.splitlines() if ln.strip()]
            if len(lines) > 6:
                snippet = "\n".join(lines[:4]) + "\n// ..."
                return f"```\n{snippet}\n```"
            return match.group(0)

        text = re.sub(r"```(?:\w+)?\n([\s\S]*?)```", _clamp_block, text)

    # Check if a large chunk of any reference solution appears verbatim
    for sol in solution_files.values():
        norm_sol = re.sub(r"\s+", " ", sol).strip()
        norm_hint = re.sub(r"\s+", " ", text).strip()
        if len(norm_sol) > 120 and norm_sol[:120] in norm_hint:
            return (
                "Focus on the failing requirement and trace how data flows through the buggy section. "
                "Apply the fix step by step and re-run the tests to verify."
            )

    return text
