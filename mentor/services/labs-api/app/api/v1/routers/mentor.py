"""API routes for the Codyss(e)y AI Mentor."""
from __future__ import annotations

from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.db.database import get_db
from app.reverse_classroom import sarvam_service
from app.mentor.aggregator import aggregate_student_activity
from app.mentor.ai_service import (
    clear_chat_history,
    generate_mentor_chat_reply,
    get_chat_history,
    synthesize_overview_with_ai,
)
from app.mentor.analyzer import (
    analyze_strengths_and_weaknesses,
    generate_deterministic_insights,
    generate_deterministic_recommendations,
)
from app.mentor.roadmap_service import DEFAULT_CAREER_GOAL, get_or_generate_roadmap
from app.mentor.schemas import (
    LearningRoadmap,
    MentorChatHistoryResponse,
    MentorChatRequest,
    MentorChatResponse,
    MentorOverviewResponse,
    RoadmapGoalRequest,
    WeeklyProgressReport,
)
from app.mentor.weekly_service import generate_weekly_report
from app.services.auth_service import get_current_user_optional

router = APIRouter(prefix="/mentor", tags=["AI Mentor"])


async def _get_goal(db: Any, user_id: str) -> str:
    doc = await db["mentor_roadmaps"].find_one({"user_id": user_id})
    return str((doc or {}).get("career_goal") or DEFAULT_CAREER_GOAL)


@router.get("/overview", response_model=MentorOverviewResponse)
async def get_mentor_overview(
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    snapshot, raw_context = await aggregate_student_activity(db, current_user)
    career_goal = await _get_goal(db, snapshot.user_id)
    strengths, weaknesses = analyze_strengths_and_weaknesses(snapshot)
    baseline_insights = generate_deterministic_insights(snapshot, strengths, weaknesses)
    recommendations = generate_deterministic_recommendations(
        snapshot, raw_context, weaknesses, career_goal
    )
    greeting, mentor_summary, insights, ai_powered = await synthesize_overview_with_ai(
        snapshot, career_goal, strengths, weaknesses, baseline_insights
    )

    return MentorOverviewResponse(
        greeting=greeting,
        mentor_summary=mentor_summary,
        ai_powered=ai_powered,
        career_goal=career_goal,
        snapshot=snapshot,
        strengths=strengths,
        weaknesses=weaknesses,
        insights=insights,
        recommendations=recommendations,
    )


@router.get("/roadmap", response_model=LearningRoadmap)
async def get_mentor_roadmap(
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    snapshot, raw_context = await aggregate_student_activity(db, current_user)
    strengths, weaknesses = analyze_strengths_and_weaknesses(snapshot)
    return await get_or_generate_roadmap(
        db, snapshot, raw_context, strengths, weaknesses
    )


@router.post("/roadmap", response_model=LearningRoadmap)
async def update_mentor_roadmap_goal(
    payload: RoadmapGoalRequest,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    snapshot, raw_context = await aggregate_student_activity(db, current_user)
    strengths, weaknesses = analyze_strengths_and_weaknesses(snapshot)
    return await get_or_generate_roadmap(
        db,
        snapshot,
        raw_context,
        strengths,
        weaknesses,
        career_goal=payload.career_goal.strip(),
    )


@router.get("/weekly-report", response_model=WeeklyProgressReport)
async def get_weekly_report(
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    snapshot, _ = await aggregate_student_activity(db, current_user)
    career_goal = await _get_goal(db, snapshot.user_id)
    strengths, weaknesses = analyze_strengths_and_weaknesses(snapshot)
    return await generate_weekly_report(snapshot, strengths, weaknesses, career_goal)


@router.get("/chat", response_model=MentorChatHistoryResponse)
async def get_mentor_chat_history(
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    user_id = str(current_user.get("id") or "")
    messages = await get_chat_history(db, user_id)
    return MentorChatHistoryResponse(user_id=user_id, messages=messages)


@router.post("/chat", response_model=MentorChatResponse)
async def post_mentor_chat(
    payload: MentorChatRequest,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    snapshot, raw_context = await aggregate_student_activity(db, current_user)
    career_goal = await _get_goal(db, snapshot.user_id)
    strengths, weaknesses = analyze_strengths_and_weaknesses(snapshot)
    recommendations = generate_deterministic_recommendations(
        snapshot, raw_context, weaknesses, career_goal
    )
    user_msg, mentor_msg, ai_powered = await generate_mentor_chat_reply(
        db,
        snapshot.user_id,
        payload.message,
        snapshot,
        career_goal,
        strengths,
        weaknesses,
        recommendations,
    )
    return MentorChatResponse(
        user_message=user_msg,
        mentor_message=mentor_msg,
        ai_powered=ai_powered,
    )


@router.delete("/chat")
async def delete_mentor_chat(
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    user_id = str(current_user.get("id") or "")
    await clear_chat_history(db, user_id)
    return {"status": "cleared"}


class MentorSpeakRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)


@router.post("/speak")
async def speak_mentor_reply(
    payload: MentorSpeakRequest,
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    _ = current_user
    try:
        audio_bytes, media_type = await sarvam_service.synthesize_speech(payload.text)
        return Response(content=audio_bytes, media_type=media_type)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"TTS unavailable: {exc}") from exc
