"""Groq AI interpretation & grounded interactive mentor conversation service."""
from __future__ import annotations

from datetime import datetime, timezone
import json
from typing import Any, Dict, List, Optional, Tuple
import uuid

from app.debugging import groq_client
from app.mentor.schemas import (
    MentorChatMessage,
    MentorInsight,
    MentorRecommendation,
    StrengthWeaknessItem,
    StudentActivitySnapshot,
)


def _snapshot_brief(snapshot: StudentActivitySnapshot) -> str:
    """Compact JSON summary of real student metrics for grounding Groq prompts."""
    data = {
        "name": snapshot.full_name,
        "level": snapshot.level,
        "xp": snapshot.xp,
        "streak_days": snapshot.streak_days,
        "labs": f"{snapshot.completed_labs}/{snapshot.total_labs}",
        "incomplete_labs": snapshot.incomplete_lab_titles[:4],
        "problems_solved": f"{snapshot.problems_solved}/{snapshot.total_problems}",
        "submissions": {
            "total": snapshot.total_submissions,
            "accepted": snapshot.accepted_submissions,
            "failed": snapshot.failed_submissions,
            "accuracy_percent": snapshot.accuracy_percent,
        },
        "languages": [l.model_dump() for l in snapshot.languages_used[:4]],
        "topics": [t.model_dump() for t in snapshot.topic_performance[:6]],
        "projects": f"{snapshot.projects_completed}/{snapshot.total_projects}",
        "in_progress_projects": snapshot.in_progress_projects[:3],
        "debugging": {
            "attempts": snapshot.debug_attempts,
            "solved": snapshot.debug_solved,
            "weak_categories": snapshot.debug_weak_categories,
        },
        "reverse_classroom": {
            "sessions": snapshot.reverse_classroom_sessions,
            "avg_score": snapshot.reverse_classroom_avg_score,
        },
        "last_7_days": {
            "active_days": snapshot.active_days_last_7,
            "submissions": snapshot.submissions_last_7_days,
            "solved": snapshot.solved_last_7_days,
        },
    }
    return json.dumps(data, ensure_ascii=True)


async def synthesize_overview_with_ai(
    snapshot: StudentActivitySnapshot,
    career_goal: str,
    strengths: List[StrengthWeaknessItem],
    weaknesses: List[StrengthWeaknessItem],
    baseline_insights: List[MentorInsight],
) -> Tuple[str, str, List[MentorInsight], bool]:
    """Use Groq to craft a personalized greeting, summary, and sharpened insights.

    Falls back to deterministic values if Groq is unavailable or returns invalid JSON.
    """
    first_name = snapshot.full_name.split()[0] if snapshot.full_name else snapshot.username
    fallback_greeting = f"Welcome back, {first_name}."
    if snapshot.total_submissions == 0 and snapshot.completed_labs == 0:
        fallback_summary = (
            f"I'm your Codyss(e)y Mentor. Your target is {career_goal}. "
            "Once you complete your first lab or challenge, I'll track your accuracy, speed, and topic gaps in real time."
        )
    else:
        fallback_summary = (
            f"You are Level {snapshot.level} ({snapshot.xp} XP) working toward {career_goal}. "
            f"You've solved {snapshot.problems_solved} challenges ({snapshot.accuracy_percent}% pass rate) "
            f"and completed {snapshot.completed_labs}/{snapshot.total_labs} labs."
        )

    if not groq_client.is_configured():
        return fallback_greeting, fallback_summary, baseline_insights, False

    system_prompt = (
        "You are the Codyss(e)y AI Mentor — a sharp, supportive academic and career development companion, "
        "NOT a generic chatbot and NOT a teacher lecturing lessons. "
        "Analyze ONLY the actual student metrics provided. Never invent scores, submissions, or activities that are not in the JSON. "
        "Return strict JSON with keys: "
        '"greeting" (1 short personalized line), '
        '"mentor_summary" (2 concise sentences diagnosing where the student stands and their highest-leverage focus), '
        '"insights" (array of 3-5 objects with keys: "title", "detail", "category" in [progress,weakness,practice,speed,consistency,project], '
        '"sentiment" in [positive,warning,neutral], "evidence").'
    )
    user_prompt = (
        f"Career goal: {career_goal}\n"
        f"Student metrics: {_snapshot_brief(snapshot)}\n"
        f"Detected strengths: {[s.title for s in strengths]}\n"
        f"Detected weaknesses: {[w.title for w in weaknesses]}\n"
        "Generate grounded mentor overview JSON."
    )

    result = await groq_client.chat_json(
        [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.35,
        max_tokens=1100,
    )
    if not result:
        return fallback_greeting, fallback_summary, baseline_insights, False

    greeting = str(result.get("greeting") or fallback_greeting).strip()
    summary = str(result.get("mentor_summary") or fallback_summary).strip()
    raw_insights = result.get("insights")
    parsed_insights: List[MentorInsight] = []
    valid_cats = {"progress", "weakness", "practice", "speed", "consistency", "project"}
    valid_sents = {"positive", "warning", "neutral"}

    if isinstance(raw_insights, list):
        for idx, item in enumerate(raw_insights[:5]):
            if not isinstance(item, dict) or not item.get("title") or not item.get("detail"):
                continue
            cat = str(item.get("category") or "progress").lower()
            sent = str(item.get("sentiment") or "neutral").lower()
            parsed_insights.append(
                MentorInsight(
                    id=f"ai_ins_{idx}",
                    title=str(item["title"]).strip(),
                    detail=str(item["detail"]).strip(),
                    category=cat if cat in valid_cats else "progress",  # type: ignore[arg-type]
                    sentiment=sent if sent in valid_sents else "neutral",  # type: ignore[arg-type]
                    evidence=str(item.get("evidence") or "Platform activity").strip(),
                )
            )

    return greeting, summary, parsed_insights or baseline_insights, True


async def get_chat_history(db: Any, user_id: str) -> List[MentorChatMessage]:
    doc = await db["mentor_conversations"].find_one({"user_id": user_id})
    if not doc:
        return []
    return [MentorChatMessage(**m) for m in (doc.get("messages") or [])]


async def clear_chat_history(db: Any, user_id: str) -> None:
    await db["mentor_conversations"].delete_one({"user_id": user_id})


async def generate_mentor_chat_reply(
    db: Any,
    user_id: str,
    user_text: str,
    snapshot: StudentActivitySnapshot,
    career_goal: str,
    strengths: List[StrengthWeaknessItem],
    weaknesses: List[StrengthWeaknessItem],
    recommendations: List[MentorRecommendation],
) -> Tuple[MentorChatMessage, MentorChatMessage, bool]:
    now_iso = datetime.now(timezone.utc).isoformat()
    user_msg = MentorChatMessage(
        id=f"msg_{uuid.uuid4().hex[:10]}",
        role="user",
        content=user_text.strip(),
        created_at=now_iso,
    )

    history = await get_chat_history(db, user_id)
    recent_turns = history[-10:]

    ai_powered = False
    reply_text = ""

    if groq_client.is_configured():
        system_prompt = (
            "You are the Codyss(e)y AI Mentor — a personal academic and career development companion. "
            "Rules:\n"
            "1. Ground every observation in the student's ACTUAL data below. Never fabricate progress, scores, or submissions.\n"
            "2. Do NOT act like a generic chatbot or dump long textbook lessons. Be concise, diagnostic, strategic, and actionable.\n"
            "3. Reference specific Codyss(e)y activities (labs, coding challenges, debugging arena, projects, reverse classroom) when advising next steps.\n"
            "4. Remember the current conversation context.\n\n"
            f"Career Goal: {career_goal}\n"
            f"Student Data: {_snapshot_brief(snapshot)}\n"
            f"Strengths: {[s.title + ' (' + s.evidence + ')' for s in strengths]}\n"
            f"Weaknesses: {[w.title + ' (' + w.evidence + ')' for w in weaknesses]}\n"
            f"Top Recommendations: {[r.title + ' -> ' + r.route + ' (' + r.why_recommended + ')' for r in recommendations]}"
        )
        messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
        for turn in recent_turns:
            messages.append(
                {
                    "role": "assistant" if turn.role == "mentor" else "user",
                    "content": turn.content,
                }
            )
        messages.append({"role": "user", "content": user_text.strip()})

        ai_reply = await groq_client.chat_completion(messages, temperature=0.45, max_tokens=700)
        if ai_reply:
            reply_text = ai_reply
            ai_powered = True

    if not reply_text:
        # Grounded deterministic fallback
        weak_str = weaknesses[0].title if weaknesses else "core problem-solving"
        next_rec = recommendations[0] if recommendations else None
        reply_text = (
            f"Based on your recorded activity (Level {snapshot.level}, {snapshot.problems_solved} solved challenges at "
            f"{snapshot.accuracy_percent}% accuracy, {snapshot.completed_labs}/{snapshot.total_labs} labs), "
            f"your highest-leverage focus right now is **{weak_str}**."
        )
        if next_rec:
            reply_text += f"\n\nRecommended next step: **{next_rec.title}** — {next_rec.why_recommended}"

    mentor_msg = MentorChatMessage(
        id=f"msg_{uuid.uuid4().hex[:10]}",
        role="mentor",
        content=reply_text,
        created_at=datetime.now(timezone.utc).isoformat(),
        suggested_routes=recommendations[:2],
    )

    updated_history = [m.model_dump() for m in (history + [user_msg, mentor_msg])[-40:]]
    await db["mentor_conversations"].update_one(
        {"user_id": user_id},
        {
            "$set": {
                "user_id": user_id,
                "messages": updated_history,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
        },
        upsert=True,
    )

    return user_msg, mentor_msg, ai_powered
