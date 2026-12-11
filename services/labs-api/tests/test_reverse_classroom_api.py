"""End-to-end tests for the redesigned Reverse Classroom (AI Student + Session-Level Evaluation)."""
import os
import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

os.environ["USE_IN_MEMORY_DB"] = "true"

from app.core.config import settings
from app.db.database import db_manager
from app.debugging import groq_client
from app.main import app
from app.reverse_classroom import evaluator, prompts, rag_service, sarvam_service
from app.seed import seed_dev_data


def _sample_eval_payload(overall_score_ignored=0):
    # Weights: 30, 20, 20, 15, 10, 5
    # Weighted: (90*30 + 85*20 + 80*20 + 90*15 + 85*10 + 80*5)/100 = 8600/100 = 86
    return {
        "overall_score": overall_score_ignored,
        "evaluation_confidence": "high",
        "confidence_note": "Clear explanations and concrete examples across multiple turns.",
        "dimensions": [
            {
                "name": "Conceptual accuracy",
                "weight": 30,
                "score": 90,
                "evidence": "Correctly explained why sorted order enables halving the search space.",
                "feedback": "Strong grasp of core preconditions.",
            },
            {
                "name": "Clarity of explanation",
                "weight": 20,
                "score": 85,
                "evidence": "Used simple step-by-step reasoning without jargon overload.",
                "feedback": "Easy to follow.",
            },
            {
                "name": "Depth of understanding",
                "weight": 20,
                "score": 80,
                "evidence": "Explained why discarding half is safe.",
                "feedback": "Could also touch on integer overflow in mid.",
            },
            {
                "name": "Practical examples and application",
                "weight": 15,
                "score": 90,
                "evidence": "Walked through a concrete sorted array example.",
                "feedback": "Practical and clear.",
            },
            {
                "name": "Handling follow-up doubts",
                "weight": 10,
                "score": 85,
                "evidence": "Directly addressed the student's confusion about mid +/- 1.",
                "feedback": "Patient and responsive.",
            },
            {
                "name": "Teaching approach and structure",
                "weight": 5,
                "score": 80,
                "evidence": "Moved logically from intuition to boundary updates.",
                "feedback": "Well structured.",
            },
        ],
        "what_you_taught_well": [
            {
                "concept": "Sorted precondition & half-elimination",
                "evidence": "Explained that monotonic order guarantees target cannot lie in the discarded half.",
            }
        ],
        "where_you_struggled": [
            {
                "issue": "Overflow-safe mid calculation",
                "evidence": "Not yet covered in the session.",
            }
        ],
        "best_teaching_moment": {
            "excerpt": "Because the array is sorted, if target < arr[mid], every element to the right is larger.",
            "why_effective": "Gave a crisp invariant that resolved why half the array can be skipped.",
        },
        "concepts_to_revise": ["Overflow-safe mid = low + (high - low) // 2"],
        "ai_student_feedback": "I finally understood why binary search needs a sorted array! Your example made it click.",
        "next_classroom_recommendation": {
            "subject": "Data Structures and Algorithms",
            "topic": "Lower Bound and Upper Bound",
            "reason": "Builds naturally on binary search boundary reasoning.",
        },
    }


@pytest_asyncio.fixture
async def client():
    settings.USE_IN_MEMORY_DB = True
    await db_manager.connect()
    await seed_dev_data(db_manager.db)
    await rag_service.seed_reverse_classroom_kb(db_manager.db)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    await db_manager.disconnect()


@pytest.mark.asyncio
async def test_catalog_and_rag_retrieval(client: AsyncClient):
    res = await client.get("/api/v1/reverse-classroom/catalog")
    assert res.status_code == 200
    data = res.json()

    subject_names = [s["name"] for s in data["subjects"]]
    assert subject_names == [
        "Data Structures and Algorithms",
        "Backend Development",
        "Database Development",
        "Frontend Development",
    ]
    assert data["ai_student"]["name"] == "Kabir"

    dsa_chunks = await rag_service.retrieve_context(
        db_manager.db,
        subject="Data Structures and Algorithms",
        topic="Binary Search",
        query_text="why does binary search need sorted arrays",
        top_k=3,
    )
    assert 1 <= len(dsa_chunks) <= 3
    assert dsa_chunks[0]["topic"] == "Binary Search"


def test_student_and_evaluator_prompts_are_strictly_separate():
    student_prompt = prompts.build_student_system_prompt(
        student_name="Kabir",
        subject="Backend Development",
        topic="Middleware",
        title="Express Middleware",
        difficulty="intermediate",
    )
    assert "AI STUDENT SYSTEM PROMPT" in student_prompt
    assert "You are NOT an examiner, interviewer, quiz bot, tutor, or assistant." in student_prompt
    assert "Do not display scores, XP, marks, or performance ratings during the conversation." in student_prompt
    assert "Do not reveal any evaluation rubric during the teaching session." in student_prompt

    assert "experienced technical education evaluator" in evaluator.EVALUATOR_SYSTEM_PROMPT
    assert "Conceptual accuracy: 30%" in evaluator.EVALUATOR_SYSTEM_PROMPT


@pytest.mark.asyncio
async def test_session_has_no_per_answer_scoring_and_evaluates_at_end(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
):
    captured_prompts = []

    async def fake_chat_json(messages, **kwargs):
        captured_prompts.append(messages)
        idx = len(captured_prompts)
        if idx == 1:
            return {
                "student_reply": "Hey! Why do we need the array to be sorted for Binary Search?",
                "mood": "curious",
                "question_type": "why_based",
                "current_subtopic": "Sorted precondition",
            }
        if idx == 2:
            return {
                "student_reply": "Ohhh, so because it's sorted we can eliminate half the array! What happens if I forget +1 or -1 when updating low or high?",
                "mood": "aha",
                "question_type": "edge_case",
                "current_subtopic": "Boundary updates",
                "concepts_discussed": ["sorted precondition", "half-space elimination"],
                "open_doubts": ["boundary updates (mid + 1 / mid - 1)"],
                "misconception_identified": None,
                "suggest_conclude": False,
            }
        return _sample_eval_payload(overall_score_ignored=50)

    monkeypatch.setattr(groq_client, "is_configured", lambda: True)
    monkeypatch.setattr(groq_client, "chat_json", fake_chat_json)

    # 1. Create session (custom subject & text mode)
    create_res = await client.post(
        "/api/v1/reverse-classroom/sessions",
        json={
            "subject": "Data Structures and Algorithms",
            "topic": "Binary Search",
            "title": "Understanding Binary Search in Sorted Arrays",
            "difficulty": "intermediate",
            "interaction_mode": "text",
        },
    )
    assert create_res.status_code == 200
    sess = create_res.json()
    session_id = sess["id"]
    assert "turn_assessments" not in sess
    assert "ai_understanding_score" not in sess["session_state"]
    assert "session_progress" not in sess["session_state"]

    # 2. Teacher sends explanation — NO per-answer score stored
    msg_res = await client.post(
        f"/api/v1/reverse-classroom/sessions/{session_id}/message",
        json={
            "content": "Because the array is sorted, if target < arr[mid], every element to the right is larger, so we discard the right half."
        },
    )
    assert msg_res.status_code == 200
    updated_sess = msg_res.json()["session"]
    assert updated_sess["session_state"]["turns_completed"] == 1
    assert "turn_assessments" not in updated_sess
    assert "ai_understanding_score" not in updated_sess["session_state"]

    # 3. End session -> Evaluator runs and computes weighted score = 86
    end_res = await client.post(
        f"/api/v1/reverse-classroom/sessions/{session_id}/end"
    )
    assert end_res.status_code == 200
    ended = end_res.json()
    assert ended["status"] == "completed"
    ev = ended["final_evaluation"]
    assert ev["overall_score"] == 86
    assert len(ev["dimensions"]) == 6
    assert ev["evaluation_confidence"] == "high"
    assert ev["next_classroom_recommendation"]["topic"] == "Lower Bound and Upper Bound"

    # 4. Performance dashboard reflects session-level evaluation
    perf_res = await client.get("/api/v1/reverse-classroom/performance")
    assert perf_res.status_code == 200
    perf = perf_res.json()
    assert perf["sessions_completed"] == 1
    assert perf["average_teaching_score"] == 86


@pytest.mark.asyncio
async def test_evaluator_rejects_malformed_output_without_fabricating(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
):
    calls = 0

    async def fake_chat_json(messages, **kwargs):
        nonlocal calls
        calls += 1
        if calls == 1:
            return {
                "student_reply": "Why do we use MongoDB indexes?",
                "mood": "curious",
                "question_type": "why_based",
                "current_subtopic": "Indexing",
            }
        if calls == 2:
            return {
                "student_reply": "Got it, so indexes avoid scanning every document!",
                "mood": "aha",
                "question_type": "how_it_works",
                "current_subtopic": "COLLSCAN vs IXSCAN",
                "concepts_discussed": ["B-tree index"],
                "open_doubts": [],
                "suggest_conclude": False,
            }
        # Malformed evaluator response (missing required fields)
        return {"overall_score": 99}

    monkeypatch.setattr(groq_client, "is_configured", lambda: True)
    monkeypatch.setattr(groq_client, "chat_json", fake_chat_json)

    create_res = await client.post(
        "/api/v1/reverse-classroom/sessions",
        json={"subject": "Database Development", "topic": "Indexing", "difficulty": "beginner"},
    )
    session_id = create_res.json()["id"]

    await client.post(
        f"/api/v1/reverse-classroom/sessions/{session_id}/message",
        json={"content": "Indexes store sorted pointers so MongoDB avoids full collection scans."},
    )

    end_res = await client.post(f"/api/v1/reverse-classroom/sessions/{session_id}/end")
    assert end_res.status_code == 502

    # Session must remain active and uncorrupted so user can retry ending
    sess_res = await client.get(f"/api/v1/reverse-classroom/sessions/{session_id}")
    assert sess_res.status_code == 200
    assert sess_res.json()["status"] == "active"
    assert sess_res.json()["final_evaluation"] is None


@pytest.mark.asyncio
async def test_sarvam_voice_pipeline_english_hinglish_and_language_switch(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
):
    groq_calls = []
    tts_calls = []

    async def fake_chat_json(messages, **kwargs):
        groq_calls.append(messages)
        idx = len(groq_calls)
        if idx == 1:
            return {
                "student_reply": "Hey! Why do we need middleware in Express?",
                "mood": "curious",
                "question_type": "why_based",
                "current_subtopic": "Middleware reuse",
            }
        if idx == 2:
            return {
                "student_reply": "Oh, so middleware runs before the controller! What if I forget next()?",
                "mood": "aha",
                "question_type": "edge_case",
                "current_subtopic": "next() flow",
                "concepts_discussed": ["middleware pipeline"],
                "open_doubts": ["forgetting next()"],
                "suggest_conclude": False,
            }
        return {
            "student_reply": "अच्छा! मतलब middleware request में req.user add करके controller को pass कर सकता है?",
            "mood": "aha",
            "question_type": "how_it_works",
            "current_subtopic": "req.user",
            "concepts_discussed": ["req.user mutation"],
            "open_doubts": [],
            "suggest_conclude": False,
        }

    async def fake_transcribe_audio(audio_bytes, **kwargs):
        if kwargs.get("language_mode") == "hi":
            return {
                "transcript": "हाँ, middleware request में req.user add करके next() call करता है।",
                "detected_language": "hi-IN",
                "language_short": "hi",
            }
        return {
            "transcript": "Middleware lets us reuse auth logic before the route controller runs.",
            "detected_language": "en-IN",
            "language_short": "en",
        }

    async def fake_synthesize_speech(text, **kwargs):
        tts_calls.append(kwargs)
        return b"FAKE_MP3_BYTES", "audio/mpeg"

    monkeypatch.setattr(groq_client, "is_configured", lambda: True)
    monkeypatch.setattr(groq_client, "chat_json", fake_chat_json)
    monkeypatch.setattr(sarvam_service, "transcribe_audio", fake_transcribe_audio)
    monkeypatch.setattr(sarvam_service, "synthesize_speech", fake_synthesize_speech)

    create_res = await client.post(
        "/api/v1/reverse-classroom/sessions",
        json={"subject": "Backend Development", "topic": "Middleware", "language": "en"},
    )
    session_id = create_res.json()["id"]

    v1 = await client.post(
        f"/api/v1/reverse-classroom/sessions/{session_id}/voice-turn",
        files={"audio": ("turn1.webm", b"x" * 512, "audio/webm")},
        data={"language": "en"},
    )
    assert v1.status_code == 200
    assert v1.json()["audio_base64"] is not None

    await client.patch(
        f"/api/v1/reverse-classroom/sessions/{session_id}/language",
        json={"language": "hi"},
    )
    v2 = await client.post(
        f"/api/v1/reverse-classroom/sessions/{session_id}/voice-turn",
        files={"audio": ("turn2.webm", b"y" * 512, "audio/webm")},
        data={"language": "hi"},
    )
    assert v2.status_code == 200
    assert v2.json()["response_language"] == "hi-IN"
    assert tts_calls[-1]["language_code"] == "hi-IN"
