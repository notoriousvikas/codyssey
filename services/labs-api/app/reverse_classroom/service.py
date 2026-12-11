"""Core service for Reverse Classroom sessions, RAG retrieval, and post-session evaluation."""
from __future__ import annotations

import base64
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import uuid

from fastapi import HTTPException

from app.core.exceptions import AppException, NotFoundException
from app.debugging import groq_client
from app.reverse_classroom import evaluator, prompts, rag_service, sarvam_service
from app.reverse_classroom.catalog import AI_STUDENT_PROFILE, get_catalog_payload
from app.schemas.reverse_classroom import CreateSessionRequest

SOFT_TURN_LIMIT = 12


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _strip_mongo_id(doc: Dict[str, Any]) -> Dict[str, Any]:
    if "_id" in doc:
        doc = dict(doc)
        doc.pop("_id", None)
    return doc


def _require_groq_configured() -> None:
    if not groq_client.is_configured():
        raise HTTPException(
            status_code=503,
            detail="Groq AI service is not configured on the backend (missing GROQ_API_KEY).",
        )


def _merge_unique(existing: List[str], additions: List[str], limit: int = 30) -> List[str]:
    seen = {x.strip().lower() for x in existing if x and x.strip()}
    out = list(existing)
    for item in additions:
        cleaned = (item or "").strip()
        if cleaned and cleaned.lower() not in seen:
            seen.add(cleaned.lower())
            out.append(cleaned)
    return out[:limit]


async def get_catalog() -> Dict[str, Any]:
    return get_catalog_payload()


async def create_session(
    db: Any,
    student_id: str,
    payload: CreateSessionRequest,
) -> Dict[str, Any]:
    _require_groq_configured()

    subject = payload.subject.strip()
    topic = payload.topic.strip()
    title = (payload.title or "").strip() or f"Teaching {topic}"
    difficulty = payload.difficulty
    language = payload.language
    interaction_mode = payload.interaction_mode
    student_name = AI_STUDENT_PROFILE["name"]

    rag_chunks = await rag_service.retrieve_context(
        db,
        subject=subject,
        topic=topic,
        query_text=f"{title} {difficulty}",
        top_k=4,
    )
    rag_context = rag_service.format_rag_context(rag_chunks)
    rubric_concepts = rag_service.collect_rubric_concepts(rag_chunks, topic)

    messages = prompts.build_opening_messages(
        student_name=student_name,
        subject=subject,
        topic=topic,
        title=title,
        difficulty=difficulty,
        rag_context=rag_context,
        language=language,
    )
    ai_res = await groq_client.chat_json(messages, temperature=0.65, max_tokens=500)
    if not ai_res or not str(ai_res.get("student_reply") or "").strip():
        raise HTTPException(
            status_code=502,
            detail="Failed to generate opening question from Groq AI student.",
        )

    opening_reply = str(ai_res["student_reply"]).strip()
    mood = str(ai_res.get("mood") or "curious")
    q_type = str(ai_res.get("question_type") or "basic_conceptual")
    subtopic = str(ai_res.get("current_subtopic") or topic)

    now = _utc_now()
    session_id = f"rc_sess_{uuid.uuid4().hex[:12]}"
    first_msg = {
        "id": f"msg_{uuid.uuid4().hex[:10]}",
        "role": "student",
        "content": opening_reply,
        "mood": mood,
        "question_type": q_type,
        "language_code": "hi-IN" if language == "hi" else "en-IN",
        "input_mode": interaction_mode,
        "timestamp": now,
    }

    session_state = {
        "current_topic": topic,
        "current_subtopic": subtopic,
        "turns_completed": 0,
        "questions_asked": [opening_reply],
        "concepts_discussed": [],
        "open_doubts": [],
        "misconceptions_identified": [],
        "rubric_concepts": rubric_concepts,
        "suggest_conclude": False,
        "max_turns_reached": False,
    }

    rag_sources = [
        {
            "id": ch["id"],
            "title": ch["title"],
            "source": ch.get("source", "Codyssey KB"),
            "topic": ch.get("topic", topic),
        }
        for ch in rag_chunks
    ]

    session_doc: Dict[str, Any] = {
        "id": session_id,
        "student_id": student_id,
        "subject": subject,
        "topic": topic,
        "title": title,
        "difficulty": difficulty,
        "language": language,
        "interaction_mode": interaction_mode,
        "detected_language": "hi-IN" if language == "hi" else "en-IN",
        "is_custom_subject": payload.is_custom_subject,
        "is_custom_topic": payload.is_custom_topic,
        "ai_student": AI_STUDENT_PROFILE,
        "status": "active",
        "conversation_history": [first_msg],
        "questions_asked": [opening_reply],
        "teacher_explanations": [],
        "session_state": session_state,
        "rag_sources": rag_sources,
        "created_at": now,
        "updated_at": now,
        "ended_at": None,
        "duration_seconds": 0,
        "final_evaluation": None,
    }

    await db["reverse_classroom_sessions"].insert_one(dict(session_doc))
    return _strip_mongo_id(session_doc)


async def list_sessions(
    db: Any,
    student_id: str,
    limit: int = 30,
) -> List[Dict[str, Any]]:
    docs = (
        await db["reverse_classroom_sessions"]
        .find({"student_id": student_id})
        .sort("updated_at", -1)
        .limit(limit)
        .to_list(length=limit)
    )
    summaries = []
    for d in docs:
        eval_data = d.get("final_evaluation") or {}
        state = d.get("session_state") or {}
        summaries.append(
            {
                "id": d["id"],
                "subject": d["subject"],
                "topic": d["topic"],
                "title": d["title"],
                "difficulty": d["difficulty"],
                "language": d.get("language", "en"),
                "status": d["status"],
                "turns_completed": state.get("turns_completed", len(d.get("teacher_explanations") or [])),
                "overall_score": eval_data.get("overall_score"),
                "evaluation_confidence": eval_data.get("evaluation_confidence"),
                "concepts_discussed": state.get("concepts_discussed", []),
                "created_at": d["created_at"],
                "updated_at": d["updated_at"],
                "ended_at": d.get("ended_at"),
                "duration_seconds": d.get("duration_seconds", 0),
            }
        )
    return summaries


async def get_session(
    db: Any,
    student_id: str,
    session_id: str,
) -> Dict[str, Any]:
    doc = await db["reverse_classroom_sessions"].find_one(
        {"id": session_id, "student_id": student_id}
    )
    if not doc:
        raise NotFoundException("Reverse Classroom session", session_id)
    return _strip_mongo_id(doc)


async def update_session_language(
    db: Any,
    student_id: str,
    session_id: str,
    language: str,
) -> Dict[str, Any]:
    session = await get_session(db, student_id, session_id)
    updates: Dict[str, Any] = {
        "language": language,
        "updated_at": _utc_now(),
    }
    if language in ("en", "hi"):
        updates["detected_language"] = sarvam_service.to_bcp47(language)
    await db["reverse_classroom_sessions"].update_one(
        {"id": session_id, "student_id": student_id},
        {"$set": updates},
    )
    return _strip_mongo_id({**session, **updates})


async def submit_teacher_message(
    db: Any,
    student_id: str,
    session_id: str,
    content: str,
    *,
    language: Optional[str] = None,
    detected_language: Optional[str] = None,
    input_mode: str = "text",
    is_voice: bool = False,
) -> Dict[str, Any]:
    _require_groq_configured()

    session = await get_session(db, student_id, session_id)
    if session.get("status") != "active":
        raise AppException(400, "This classroom session has already ended.", "SESSION_ENDED")

    teacher_text = content.strip()
    if not teacher_text:
        raise AppException(400, "Explanation cannot be empty.", "EMPTY_EXPLANATION")

    active_lang = language or session.get("language") or "en"
    eff_detected = detected_language or session.get("detected_language") or (
        "hi-IN" if active_lang == "hi" else "en-IN"
    )
    if active_lang == "en":
        response_bcp47 = "en-IN"
    elif active_lang == "hi":
        response_bcp47 = "hi-IN"
    else:
        response_bcp47 = sarvam_service.to_bcp47(
            sarvam_service.normalize_language_short(eff_detected)
        )

    now = _utc_now()
    history = list(session.get("conversation_history") or [])
    teacher_explanations = list(session.get("teacher_explanations") or [])
    state = dict(session.get("session_state") or {})
    questions_asked = list(session.get("questions_asked") or [])

    turn_number = len(teacher_explanations) + 1
    teacher_msg = {
        "id": f"msg_{uuid.uuid4().hex[:10]}",
        "role": "teacher",
        "content": teacher_text,
        "language_code": eff_detected,
        "input_mode": input_mode,
        "timestamp": now,
    }
    history.append(teacher_msg)
    teacher_explanations.append(
        {
            "turn": turn_number,
            "content": teacher_text,
            "timestamp": now,
        }
    )

    rag_chunks = await rag_service.retrieve_context(
        db,
        subject=session["subject"],
        topic=session["topic"],
        query_text=f"{state.get('current_subtopic', '')} {teacher_text}",
        top_k=4,
    )
    rag_context = rag_service.format_rag_context(rag_chunks)

    ai_messages = prompts.build_turn_messages(
        student_name=AI_STUDENT_PROFILE["name"],
        subject=session["subject"],
        topic=session["topic"],
        title=session["title"],
        difficulty=session["difficulty"],
        rag_context=rag_context,
        session_state=state,
        conversation_history=history[:-1],
        latest_teacher_message=teacher_text,
        language=active_lang,
        detected_language=eff_detected,
        is_voice=is_voice,
    )

    ai_res = await groq_client.chat_json(ai_messages, temperature=0.65, max_tokens=750)
    if not ai_res or not str(ai_res.get("student_reply") or "").strip():
        raise HTTPException(
            status_code=502,
            detail="Failed to get response from Groq AI student.",
        )

    student_reply = str(ai_res["student_reply"]).strip()
    mood = str(ai_res.get("mood") or "curious")
    q_type = str(ai_res.get("question_type") or "how_it_works")
    subtopic = str(ai_res.get("current_subtopic") or state.get("current_subtopic") or session["topic"])

    student_msg = {
        "id": f"msg_{uuid.uuid4().hex[:10]}",
        "role": "student",
        "content": student_reply,
        "mood": mood,
        "question_type": q_type,
        "language_code": response_bcp47,
        "input_mode": input_mode,
        "timestamp": _utc_now(),
    }
    history.append(student_msg)
    questions_asked.append(student_reply)

    concepts_discussed = _merge_unique(
        state.get("concepts_discussed") or [],
        ai_res.get("concepts_discussed") or [],
    )
    open_doubts = [
        d.strip()
        for d in (ai_res.get("open_doubts") or [])
        if isinstance(d, str) and d.strip()
    ][:5]

    misconceptions = list(state.get("misconceptions_identified") or [])
    mc = ai_res.get("misconception_identified")
    if isinstance(mc, str) and mc.strip() and mc.strip().lower() != "null":
        misconceptions = _merge_unique(misconceptions, [mc.strip()], limit=20)

    suggest_conclude = bool(ai_res.get("suggest_conclude", False)) or (turn_number >= SOFT_TURN_LIMIT)

    state.update(
        {
            "current_subtopic": subtopic,
            "turns_completed": turn_number,
            "questions_asked": questions_asked[-25:],
            "concepts_discussed": concepts_discussed,
            "open_doubts": open_doubts,
            "misconceptions_identified": misconceptions,
            "suggest_conclude": suggest_conclude,
            "max_turns_reached": turn_number >= SOFT_TURN_LIMIT,
        }
    )

    existing_sources = {s["id"]: s for s in (session.get("rag_sources") or [])}
    for ch in rag_chunks:
        existing_sources[ch["id"]] = {
            "id": ch["id"],
            "title": ch["title"],
            "source": ch.get("source", "Codyssey KB"),
            "topic": ch.get("topic", session["topic"]),
        }

    created_at = session.get("created_at") or now
    if isinstance(created_at, datetime) and created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    duration_seconds = max(0, int((now - created_at).total_seconds()))

    updates = {
        "language": active_lang,
        "detected_language": eff_detected,
        "conversation_history": history,
        "questions_asked": questions_asked,
        "teacher_explanations": teacher_explanations,
        "session_state": state,
        "rag_sources": list(existing_sources.values()),
        "updated_at": now,
        "duration_seconds": duration_seconds,
    }
    await db["reverse_classroom_sessions"].update_one(
        {"id": session_id, "student_id": student_id},
        {"$set": updates},
    )

    updated = _strip_mongo_id({**session, **updates})
    return {
        "session": updated,
        "teacher_message": teacher_msg,
        "student_message": student_msg,
        "rag_sources_used": [
            {"id": c["id"], "title": c["title"], "source": c.get("source", "")}
            for c in rag_chunks
        ],
    }


async def submit_voice_turn(
    db: Any,
    student_id: str,
    session_id: str,
    audio_bytes: bytes,
    *,
    filename: str = "recording.webm",
    content_type: Optional[str] = "audio/webm",
    language: Optional[str] = None,
) -> Dict[str, Any]:
    """Full voice pipeline: Sarvam STT (saaras:v4) -> Groq + RAG -> Sarvam TTS (bulbul:v4-flash)."""
    session = await get_session(db, student_id, session_id)
    if session.get("status") != "active":
        raise AppException(400, "This classroom session has already ended.", "SESSION_ENDED")

    active_lang = language or session.get("language") or "auto"
    rubric_terms = (session.get("session_state") or {}).get("rubric_concepts") or []

    stt_res = await sarvam_service.transcribe_audio(
        audio_bytes,
        filename=filename,
        content_type=content_type,
        language_mode=active_lang,
        subject=session.get("subject", ""),
        topic=session.get("topic", ""),
        extra_keyterms=rubric_terms,
    )
    transcript = stt_res["transcript"]
    detected_bcp = stt_res["detected_language"]

    turn_res = await submit_teacher_message(
        db,
        student_id,
        session_id,
        transcript,
        language=active_lang,
        detected_language=detected_bcp,
        input_mode="voice",
        is_voice=True,
    )

    student_msg = turn_res["student_message"]
    response_lang = student_msg.get("language_code") or detected_bcp

    audio_b64: Optional[str] = None
    audio_mime: Optional[str] = None
    tts_error: Optional[str] = None
    try:
        tts_bytes, tts_mime = await sarvam_service.synthesize_speech(
            student_msg["content"],
            language_code=response_lang,
        )
        audio_b64 = base64.b64encode(tts_bytes).decode("ascii")
        audio_mime = tts_mime
    except Exception as exc:
        tts_error = str(getattr(exc, "detail", None) or "Voice synthesis unavailable; text reply saved.")

    return {
        **turn_res,
        "transcript": transcript,
        "detected_language": detected_bcp,
        "response_language": response_lang,
        "audio_base64": audio_b64,
        "audio_mime_type": audio_mime,
        "tts_error": tts_error,
    }


async def end_session(
    db: Any,
    student_id: str,
    session_id: str,
) -> Dict[str, Any]:
    session = await get_session(db, student_id, session_id)
    if session.get("status") == "completed" and session.get("final_evaluation"):
        return session

    _require_groq_configured()

    history = list(session.get("conversation_history") or [])
    state = dict(session.get("session_state") or {})
    if len(session.get("teacher_explanations") or []) == 0:
        raise AppException(
            400,
            "Teach at least one explanation before ending the classroom for evaluation.",
            "INSUFFICIENT_TEACHING_DATA",
        )

    rag_chunks = await rag_service.retrieve_context(
        db,
        subject=session["subject"],
        topic=session["topic"],
        query_text=f"{session['title']} {' '.join(state.get('concepts_discussed') or [])}",
        top_k=5,
    )
    rag_context = rag_service.format_rag_context(rag_chunks)

    final_eval = await evaluator.evaluate_session(
        student_name=AI_STUDENT_PROFILE["name"],
        subject=session["subject"],
        topic=session["topic"],
        title=session["title"],
        difficulty=session["difficulty"],
        rag_context=rag_context,
        session_state=state,
        conversation_history=history,
    )

    now = _utc_now()
    created_at = session.get("created_at") or now
    if isinstance(created_at, datetime) and created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    duration_seconds = max(1, int((now - created_at).total_seconds()))

    updates = {
        "status": "completed",
        "final_evaluation": final_eval,
        "ended_at": now,
        "updated_at": now,
        "duration_seconds": duration_seconds,
    }
    await db["reverse_classroom_sessions"].update_one(
        {"id": session_id, "student_id": student_id},
        {"$set": updates},
    )

    await _update_student_profile(db, student_id)
    return _strip_mongo_id({**session, **updates})


async def _update_student_profile(db: Any, student_id: str) -> Dict[str, Any]:
    completed = (
        await db["reverse_classroom_sessions"]
        .find({"student_id": student_id, "status": "completed"})
        .sort("ended_at", -1)
        .to_list(length=200)
    )

    total_sessions = len(completed)
    scores: List[int] = []
    acc_scores: List[int] = []
    clarity_scores: List[int] = []
    depth_scores: List[int] = []
    mastered_concepts: List[str] = []
    topics_taught: List[str] = []

    for s in completed:
        ev = s.get("final_evaluation") or {}
        if "overall_score" in ev:
            scores.append(int(ev["overall_score"]))
        for dim in ev.get("dimensions") or []:
            dname = (dim.get("name") or "").lower()
            if "accuracy" in dname:
                acc_scores.append(int(dim.get("score", 0)))
            elif "clarity" in dname:
                clarity_scores.append(int(dim.get("score", 0)))
            elif "depth" in dname:
                depth_scores.append(int(dim.get("score", 0)))

        well_concepts = [
            item["concept"] if isinstance(item, dict) else str(item)
            for item in (ev.get("what_you_taught_well") or [])
        ]
        mastered_concepts = _merge_unique(mastered_concepts, well_concepts, limit=50)
        if ev.get("overall_score", 0) >= 65:
            topics_taught = _merge_unique(topics_taught, [s["topic"]], limit=40)

    def _avg(vals: List[int]) -> int:
        return round(sum(vals) / len(vals)) if vals else 0

    profile = {
        "student_id": student_id,
        "sessions_completed": total_sessions,
        "average_teaching_score": _avg(scores),
        "average_technical_accuracy": _avg(acc_scores),
        "average_explanation_clarity": _avg(clarity_scores),
        "average_depth": _avg(depth_scores),
        "concepts_mastered": mastered_concepts,
        "topics_mastered": topics_taught,
        "updated_at": _utc_now(),
    }

    await db["reverse_classroom_profiles"].update_one(
        {"student_id": student_id},
        {"$set": profile},
        upsert=True,
    )
    return _strip_mongo_id(profile)


async def get_performance_dashboard(db: Any, student_id: str) -> Dict[str, Any]:
    profile = await db["reverse_classroom_profiles"].find_one({"student_id": student_id})
    if not profile:
        profile = await _update_student_profile(db, student_id)
    else:
        profile = _strip_mongo_id(profile)
    sessions = await list_sessions(db, student_id, limit=20)
    active_count = sum(1 for s in sessions if s["status"] == "active")

    return {
        "student_id": student_id,
        "sessions_completed": profile.get("sessions_completed", 0),
        "active_sessions": active_count,
        "average_teaching_score": profile.get("average_teaching_score", 0),
        "average_technical_accuracy": profile.get("average_technical_accuracy", 0),
        "average_explanation_clarity": profile.get("average_explanation_clarity", 0),
        "average_depth": profile.get("average_depth", 0),
        "concepts_mastered": profile.get("concepts_mastered", []),
        "topics_mastered": profile.get("topics_mastered", []),
        "recent_sessions": sessions,
    }
