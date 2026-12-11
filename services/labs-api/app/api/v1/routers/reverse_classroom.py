"""FastAPI router for Reverse Classroom (/api/v1/reverse-classroom/*)."""
from __future__ import annotations

from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from fastapi.responses import StreamingResponse

from app.db.database import get_db
from app.reverse_classroom import sarvam_service, service
from app.schemas.reverse_classroom import (
    CreateSessionRequest,
    TTSRequest,
    TeacherMessageRequest,
    UpdateLanguageRequest,
)
from app.services.auth_service import get_current_user_optional

router = APIRouter(prefix="/reverse-classroom", tags=["Reverse Classroom"])


@router.get("/catalog")
async def get_reverse_classroom_catalog():
    """Return configurable subjects, topics, difficulties, and AI student profile."""
    return await service.get_catalog()


@router.get("/performance")
async def get_teaching_performance(
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    """Return aggregated teaching performance, concepts mastered, and recent sessions."""
    return await service.get_performance_dashboard(db, user["id"])


@router.get("/sessions")
async def list_classroom_sessions(
    limit: int = Query(default=30, ge=1, le=100),
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    """List previous and active Reverse Classroom sessions for the current student."""
    items = await service.list_sessions(db, user["id"], limit=limit)
    return {"items": items, "total": len(items)}


@router.post("/sessions")
async def create_classroom_session(
    payload: CreateSessionRequest,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    """Create a new Reverse Classroom session and generate the AI student's opening question."""
    return await service.create_session(db, user["id"], payload)


@router.get("/sessions/{session_id}")
async def get_classroom_session(
    session_id: str,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    """Fetch full details, conversation history, state, and evaluation for a session."""
    return await service.get_session(db, user["id"], session_id)


@router.patch("/sessions/{session_id}/language")
async def update_classroom_language(
    session_id: str,
    payload: UpdateLanguageRequest,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    """Switch the classroom language mode (en, hi, auto) mid-session."""
    return await service.update_session_language(
        db, user["id"], session_id, payload.language
    )


@router.post("/sessions/{session_id}/message")
async def send_teacher_explanation(
    session_id: str,
    payload: TeacherMessageRequest,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    """Submit the human teacher's explanation and receive the AI student's adaptive response."""
    return await service.submit_teacher_message(
        db,
        user["id"],
        session_id,
        payload.content,
        language=payload.language,
        input_mode="text",
        is_voice=False,
    )


@router.post("/sessions/{session_id}/voice-turn")
async def send_teacher_voice_turn(
    session_id: str,
    audio: UploadFile = File(...),
    language: Optional[str] = Form(default=None),
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    """Process a spoken explanation: Sarvam Saaras v4 STT -> Groq + RAG -> Sarvam Bulbul v4 Flash TTS."""
    audio_bytes = await audio.read()
    lang_mode = language if language in ("en", "hi", "auto") else None
    return await service.submit_voice_turn(
        db,
        user["id"],
        session_id,
        audio_bytes,
        filename=audio.filename or "recording.webm",
        content_type=audio.content_type,
        language=lang_mode,
    )


@router.post("/sessions/{session_id}/tts")
async def stream_student_tts(
    session_id: str,
    payload: TTSRequest,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    """Stream Sarvam Bulbul v4 Flash audio for any student message in the session."""
    await service.get_session(db, user["id"], session_id)
    return StreamingResponse(
        sarvam_service.stream_speech(
            payload.text,
            language_code=payload.language_code,
        ),
        media_type="audio/mpeg",
    )


@router.post("/sessions/{session_id}/end")
async def end_classroom_session(
    session_id: str,
    db: Any = Depends(get_db),
    user: Dict[str, Any] = Depends(get_current_user_optional),
):
    """End the classroom session and generate the grounded Teacher Performance Report."""
    return await service.end_session(db, user["id"], session_id)
