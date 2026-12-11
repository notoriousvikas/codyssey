"""Separate Session-Level Teaching Evaluator Engine for Reverse Classroom.

Runs ONLY after a classroom session concludes. Analyzes the entire transcript
against retrieved RAG technical knowledge using the 6-dimension weighted rubric
and validates output against `SessionEvaluationReport` before saving.
"""
from __future__ import annotations

from datetime import datetime, timezone
import json
from typing import Any, Dict, List

from fastapi import HTTPException
from pydantic import ValidationError

from app.debugging import groq_client
from app.schemas.reverse_classroom import SessionEvaluationReport

RUBRIC_DIMENSIONS = [
    ("Conceptual accuracy", 30),
    ("Clarity of explanation", 20),
    ("Depth of understanding", 20),
    ("Practical examples and application", 15),
    ("Handling follow-up doubts", 10),
    ("Teaching approach and structure", 5),
]

EVALUATOR_SYSTEM_PROMPT = """You are an experienced technical education evaluator.

Your responsibility is to assess the complete teaching performance of a student who conducted a Reverse Classroom session.

You are given:
- Selected subject and topic.
- Difficulty level.
- Complete conversation transcript.
- Questions asked by the AI student.
- Teacher's explanations.
- Technical knowledge retrieved from trusted RAG sources.
- Session context.

Evaluate the student's overall teaching ability, not individual messages.
Analyze the entire session before assigning a final score.

Do not reward message quantity, conversation length, or the number of questions answered.
Assess technical accuracy, conceptual understanding, explanation clarity, practical application, handling doubts, and teaching structure.

Acknowledge when a teacher admits they do not know something. Honesty should not automatically reduce the score. However, assess whether they understand the concepts they attempted to explain.

Distinguish between:
- Correct explanations.
- Partially correct explanations.
- Incorrect explanations.
- Unanswered questions.
- Questions that were outside the selected topic or difficulty.
- Misconceptions that were later corrected.

Do not penalize the teacher for an AI student's deliberately silly or irrelevant doubts.
Do not infer knowledge from unsupported assumptions. Base every assessment on actual conversation evidence.

Assign a final score out of 100 using the established rubric:
- Conceptual accuracy: 30%
- Clarity of explanation: 20%
- Depth of understanding: 20%
- Practical examples and application: 15%
- Handling follow-up doubts: 10%
- Teaching approach and structure: 5%

Provide a fair, detailed assessment with evidence from the session.
Never inflate the score just to make the student feel good.
Never reduce the score arbitrarily.
If there is insufficient evidence, clearly state that confidence in the assessment is limited and recommend another session rather than pretending to have certainty."""


def _build_evaluator_messages(
    *,
    student_name: str,
    subject: str,
    topic: str,
    title: str,
    difficulty: str,
    rag_context: str,
    session_state: Dict[str, Any],
    conversation_history: List[Dict[str, Any]],
) -> List[Dict[str, str]]:
    transcript_lines = []
    ai_questions = []
    teacher_explanations = []
    for idx, m in enumerate(conversation_history, start=1):
        speaker = f"{student_name} (AI Student)" if m.get("role") == "student" else "Human Teacher"
        content = m.get("content", "")
        transcript_lines.append(f"[Turn {idx}] {speaker}: {content}")
        if m.get("role") == "student":
            ai_questions.append(content)
        else:
            teacher_explanations.append(content)

    transcript = "\n\n".join(transcript_lines)
    rubric_spec = [{"name": n, "weight": w} for n, w in RUBRIC_DIMENSIONS]

    user_prompt = f"""Session Context:
- Subject: {subject}
- Topic: {topic}
- Lesson Title: {title}
- Difficulty: {difficulty}
- Teacher Explanations Count: {len(teacher_explanations)}
- AI Questions Count: {len(ai_questions)}
- Concepts Discussed: {json.dumps(session_state.get("concepts_discussed") or [])}
- Misconceptions Identified: {json.dumps(session_state.get("misconceptions_identified") or [])}

[TRUSTED RAG REFERENCE KNOWLEDGE FOR FACTUAL VALIDATION]
{rag_context}

[COMPLETE CONVERSATION TRANSCRIPT]
{transcript}

[RUBRIC WEIGHTS]
{json.dumps(rubric_spec)}

Evaluate the complete teaching session and return strictly valid JSON matching this exact schema:
{{
  "overall_score": 0-100 integer (weighted average of the 6 dimensions),
  "evaluation_confidence": "high | medium | low",
  "confidence_note": "short note explaining confidence level based on available evidence",
  "dimensions": [
    {{
      "name": "Conceptual accuracy",
      "weight": 30,
      "score": 0-100,
      "evidence": "specific evidence from the transcript",
      "feedback": "concise assessment"
    }},
    {{
      "name": "Clarity of explanation",
      "weight": 20,
      "score": 0-100,
      "evidence": "specific evidence from the transcript",
      "feedback": "concise assessment"
    }},
    {{
      "name": "Depth of understanding",
      "weight": 20,
      "score": 0-100,
      "evidence": "specific evidence from the transcript",
      "feedback": "concise assessment"
    }},
    {{
      "name": "Practical examples and application",
      "weight": 15,
      "score": 0-100,
      "evidence": "specific evidence from the transcript",
      "feedback": "concise assessment"
    }},
    {{
      "name": "Handling follow-up doubts",
      "weight": 10,
      "score": 0-100,
      "evidence": "specific evidence from the transcript",
      "feedback": "concise assessment"
    }},
    {{
      "name": "Teaching approach and structure",
      "weight": 5,
      "score": 0-100,
      "evidence": "specific evidence from the transcript",
      "feedback": "concise assessment"
    }}
  ],
  "what_you_taught_well": [
    {{"concept": "...", "evidence": "conversation evidence"}}
  ],
  "where_you_struggled": [
    {{"issue": "...", "evidence": "conversation evidence or unanswered doubt"}}
  ],
  "best_teaching_moment": {{
    "excerpt": "quote or concise summary of the strongest explanation",
    "why_effective": "why it helped the student understand"
  }},
  "concepts_to_revise": ["specific concept based on observed weaknesses"],
  "ai_student_feedback": "first-person feedback in {student_name}'s voice reflecting what they understood or still find confusing",
  "next_classroom_recommendation": {{
    "subject": "{subject}",
    "topic": "logical next topic based on performance",
    "reason": "why this next topic fits"
  }}
}}"""

    return [
        {"role": "system", "content": EVALUATOR_SYSTEM_PROMPT},
        {"role": "user", "content": user_prompt},
    ]


async def evaluate_session(
    *,
    student_name: str,
    subject: str,
    topic: str,
    title: str,
    difficulty: str,
    rag_context: str,
    session_state: Dict[str, Any],
    conversation_history: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """Run post-session evaluation and validate strictly against SessionEvaluationReport."""
    messages = _build_evaluator_messages(
        student_name=student_name,
        subject=subject,
        topic=topic,
        title=title,
        difficulty=difficulty,
        rag_context=rag_context,
        session_state=session_state,
        conversation_history=conversation_history,
    )

    raw = await groq_client.chat_json(messages, temperature=0.25, max_tokens=2000)
    if not raw or not isinstance(raw, dict):
        raise HTTPException(
            status_code=502,
            detail="Session evaluator failed to produce a response. Please try ending the session again.",
        )

    # Normalize dimension weights to canonical rubric weights and validate schema
    dims = raw.get("dimensions")
    if isinstance(dims, list) and len(dims) == 6:
        for idx, (canon_name, canon_weight) in enumerate(RUBRIC_DIMENSIONS):
            if isinstance(dims[idx], dict):
                dims[idx].setdefault("name", canon_name)
                dims[idx]["weight"] = canon_weight

        # Compute weighted score deterministically from validated dimension scores
        try:
            weighted_sum = sum(
                int(round(float(d["score"]))) * int(d["weight"]) for d in dims
            )
            raw["overall_score"] = max(0, min(100, round(weighted_sum / 100)))
        except (KeyError, TypeError, ValueError):
            pass

    try:
        validated = SessionEvaluationReport.model_validate(raw)
    except ValidationError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Session evaluator returned malformed report schema: {exc.errors()[0].get('msg', 'invalid output')}",
        )

    report = validated.model_dump()
    report["evaluated_at"] = datetime.now(timezone.utc)
    return report
