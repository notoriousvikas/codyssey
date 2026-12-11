"""Server-side Sarvam AI Speech Service (STT: saaras:v4, TTS: bulbul:v4-flash).

- Reads `SARVAM_API_KEY` strictly from backend `settings` (never exposed or logged).
- Uses `httpx.AsyncClient` so FastAPI's event loop is never blocked.
- Supports English (`en-IN`), Hindi (`hi-IN`), and Auto Detect (`unknown`) with
  `codemix` mode and technical `keyterms` for Hinglish programming education.
"""
from __future__ import annotations

import asyncio
import base64
import json
import re
from typing import AsyncIterator, Dict, List, Optional, Tuple

import httpx
from fastapi import HTTPException

from app.core.config import settings
from app.core.exceptions import AppException

SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text"
SARVAM_TTS_URL = "https://api.sarvam.ai/text-to-speech"
SARVAM_TTS_STREAM_URL = "https://api.sarvam.ai/text-to-speech/stream"

STT_MODEL = "saaras:v4"
TTS_MODEL = "bulbul:v4-flash"
DEFAULT_SPEAKER = "shubh_enhi_ads"

MAX_AUDIO_BYTES = 10 * 1024 * 1024  # 10 MB
MIN_AUDIO_BYTES = 128

ALLOWED_AUDIO_MIMES = {
    "audio/webm",
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/mpeg",
    "audio/mp3",
    "audio/ogg",
    "audio/opus",
    "audio/mp4",
    "audio/m4a",
    "audio/x-m4a",
    "audio/flac",
    "video/webm",  # Some browsers label MediaRecorder audio-only webm as video/webm
}

BASE_TECH_KEYTERMS: List[str] = [
    "API",
    "REST API",
    "middleware",
    "MongoDB",
    "React",
    "JavaScript",
    "TypeScript",
    "Node.js",
    "Express",
    "FastAPI",
    "Python",
    "recursion",
    "binary search",
    "authentication",
    "authorization",
    "indexing",
    "aggregation",
    "async await",
    "JWT",
    "HTTP",
    "JSON",
    "CRUD",
    "array",
    "linked list",
    "hash map",
    "dynamic programming",
    "time complexity",
    "O(log n)",
    "O(n)",
    "useState",
    "useEffect",
    "DOM",
    "schema",
    "controller",
    "next()",
]


def is_configured() -> bool:
    return bool(settings.SARVAM_API_KEY and settings.SARVAM_API_KEY.strip())


def require_sarvam_configured() -> str:
    if not is_configured():
        raise HTTPException(
            status_code=503,
            detail="Sarvam AI voice service is not configured on the backend (missing SARVAM_API_KEY).",
        )
    return settings.SARVAM_API_KEY.strip()


def clean_mime_type(content_type: Optional[str]) -> str:
    raw = (content_type or "audio/webm").split(";")[0].strip().lower()
    if raw == "video/webm":
        return "audio/webm"
    return raw


def validate_audio_upload(audio_bytes: bytes, content_type: Optional[str]) -> str:
    if not audio_bytes or len(audio_bytes) < MIN_AUDIO_BYTES:
        raise AppException(
            400,
            "Recorded audio is empty or too short. Please speak clearly and try again.",
            "EMPTY_AUDIO",
        )
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        raise AppException(
            413,
            "Audio file exceeds the 10 MB limit. Keep each explanation under 30 seconds.",
            "AUDIO_TOO_LARGE",
        )
    mime = clean_mime_type(content_type)
    if mime not in ALLOWED_AUDIO_MIMES:
        raise AppException(
            400,
            f"Unsupported audio format '{mime}'. Supported formats: webm, wav, mp3, ogg, m4a, flac.",
            "UNSUPPORTED_AUDIO_FORMAT",
        )
    return mime


def build_keyterms(subject: str, topic: str, extra_terms: Optional[List[str]] = None) -> List[str]:
    terms: List[str] = []
    seen = set()
    candidates = [topic, subject] + (extra_terms or []) + BASE_TECH_KEYTERMS
    for item in candidates:
        # Sarvam STT rejects individual keyterms containing commas or semicolons.
        for part in re.split(r"[,;]+", item or ""):
            cleaned = re.sub(r"\s+", " ", part).strip()
            if not cleaned or len(cleaned) > 64:
                continue
            low = cleaned.lower()
            if low not in seen:
                seen.add(low)
                terms.append(cleaned)
            if len(terms) >= 50:
                return terms
    return terms


def _extract_sarvam_error(resp: httpx.Response) -> str:
    try:
        payload = resp.json()
        err = payload.get("error")
        if isinstance(err, dict) and err.get("message"):
            return str(err["message"])
        if payload.get("message"):
            return str(payload["message"])
    except Exception:
        pass
    return f"status {resp.status_code}"


def normalize_language_short(lang_code: Optional[str], fallback: str = "en") -> str:
    code = (lang_code or "").strip().lower()
    if code.startswith("hi"):
        return "hi"
    if code.startswith("en"):
        return "en"
    return fallback if fallback in ("en", "hi") else "en"


def to_bcp47(lang_short: str) -> str:
    return "hi-IN" if lang_short == "hi" else "en-IN"


def _detect_script_fallback(text: str) -> str:
    """Fallback heuristic if Sarvam omits language_code: check for Devanagari characters."""
    if re.search(r"[\u0900-\u097F]", text or ""):
        return "hi-IN"
    return "en-IN"


def _sanitize_for_tts(text: str, max_chars: int = 2400) -> str:
    cleaned = re.sub(r"```[\s\S]*?```", " ", text or "")
    cleaned = cleaned.replace("`", "")
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned[:max_chars]


async def transcribe_audio(
    audio_bytes: bytes,
    *,
    filename: str = "recording.webm",
    content_type: Optional[str] = "audio/webm",
    language_mode: str = "auto",
    subject: str = "",
    topic: str = "",
    extra_keyterms: Optional[List[str]] = None,
    timeout: float = 25.0,
) -> Dict[str, str]:
    """Transcribe speech using Sarvam Saaras v4 with Hinglish codemix & keyterm prompting."""
    api_key = require_sarvam_configured()
    mime = validate_audio_upload(audio_bytes, content_type)

    if language_mode == "en":
        lang_code = "en-IN"
        stt_mode = "transcribe"
    elif language_mode == "hi":
        lang_code = "hi-IN"
        stt_mode = "codemix"
    else:
        lang_code = "unknown"
        stt_mode = "codemix"

    keyterms = build_keyterms(subject, topic, extra_keyterms)
    form_data: Dict[str, str] = {
        "model": STT_MODEL,
        "mode": stt_mode,
        "language_code": lang_code,
        "keyterms": json.dumps(keyterms),
    }
    headers = {"api-subscription-key": api_key}

    last_error: Optional[str] = None
    for attempt in range(2):
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                resp = await client.post(
                    SARVAM_STT_URL,
                    headers=headers,
                    data=form_data,
                    files={"file": (filename, audio_bytes, mime)},
                )
            if resp.status_code == 200:
                payload = resp.json()
                transcript = str(payload.get("transcript") or "").strip()
                if not transcript:
                    raise AppException(
                        422,
                        "No speech was detected in your recording. Please try speaking closer to the mic.",
                        "EMPTY_TRANSCRIPT",
                    )
                detected_bcp = str(
                    payload.get("language_code")
                    or (
                        _detect_script_fallback(transcript)
                        if language_mode == "auto"
                        else to_bcp47(language_mode)
                    )
                )
                return {
                    "transcript": transcript,
                    "detected_language": detected_bcp,
                    "language_short": normalize_language_short(
                        detected_bcp,
                        fallback="hi" if language_mode == "hi" else "en",
                    ),
                }
            if resp.status_code in (429, 500, 502, 503, 504) and attempt == 0:
                await asyncio.sleep(0.5)
                continue
            last_error = f"Sarvam STT failed ({_extract_sarvam_error(resp)})"
            break
        except AppException:
            raise
        except httpx.TimeoutException:
            last_error = "Sarvam speech recognition timed out."
            if attempt == 0:
                continue
        except httpx.HTTPError:
            last_error = "Network error communicating with Sarvam speech recognition."
            if attempt == 0:
                continue

    raise HTTPException(status_code=502, detail=last_error or "Sarvam STT failed.")


async def synthesize_speech(
    text: str,
    *,
    language_code: str = "en-IN",
    speaker: str = DEFAULT_SPEAKER,
    pace: float = 1.0,
    timeout: float = 25.0,
) -> Tuple[bytes, str]:
    """Generate speech audio using Sarvam Bulbul v4 Flash REST API."""
    api_key = require_sarvam_configured()
    clean_text = _sanitize_for_tts(text, max_chars=2400)
    if not clean_text:
        raise AppException(400, "Cannot synthesize empty text.", "EMPTY_TTS_TEXT")

    bcp_lang = to_bcp47(normalize_language_short(language_code))
    headers = {
        "api-subscription-key": api_key,
        "Content-Type": "application/json",
    }
    body = {
        "text": clean_text,
        "language_code": bcp_lang,
        "model": TTS_MODEL,
        "speaker": speaker,
        "pace": pace,
        "speech_sample_rate": 22050,
        "output_audio_codec": "mp3",
    }

    last_error: Optional[str] = None
    for attempt in range(2):
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                resp = await client.post(SARVAM_TTS_URL, headers=headers, json=body)
            if resp.status_code == 200:
                data = resp.json()
                audios = data.get("audios") or []
                if audios and isinstance(audios[0], str):
                    return base64.b64decode(audios[0]), "audio/mpeg"
                last_error = "Sarvam TTS response contained no audio."
                break
            if resp.status_code in (429, 500, 502, 503, 504) and attempt == 0:
                await asyncio.sleep(0.5)
                continue
            last_error = f"Sarvam TTS failed ({_extract_sarvam_error(resp)})"
            break
        except httpx.TimeoutException:
            last_error = "Sarvam text-to-speech timed out."
            if attempt == 0:
                continue
        except httpx.HTTPError:
            last_error = "Network error communicating with Sarvam text-to-speech."
            if attempt == 0:
                continue

    raise HTTPException(status_code=502, detail=last_error or "Sarvam TTS failed.")


async def stream_speech(
    text: str,
    *,
    language_code: str = "en-IN",
    speaker: str = DEFAULT_SPEAKER,
    pace: float = 1.0,
    timeout: float = 30.0,
) -> AsyncIterator[bytes]:
    """Stream raw MP3 audio chunks from Sarvam Bulbul v4 Flash HTTP Streaming endpoint."""
    api_key = require_sarvam_configured()
    clean_text = _sanitize_for_tts(text, max_chars=3400)
    if not clean_text:
        return

    bcp_lang = to_bcp47(normalize_language_short(language_code))
    headers = {
        "api-subscription-key": api_key,
        "Content-Type": "application/json",
    }
    body = {
        "text": clean_text,
        "language_code": bcp_lang,
        "model": TTS_MODEL,
        "speaker": speaker,
        "pace": pace,
        "speech_sample_rate": 22050,
        "output_audio_codec": "mp3",
    }

    async with httpx.AsyncClient(timeout=timeout) as client:
        async with client.stream("POST", SARVAM_TTS_STREAM_URL, headers=headers, json=body) as resp:
            if resp.status_code != 200:
                raise HTTPException(
                    status_code=502,
                    detail=f"Sarvam TTS stream failed ({_extract_sarvam_error(resp)})",
                )
            async for chunk in resp.aiter_bytes():
                if chunk:
                    yield chunk
