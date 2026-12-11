"""Dedicated AI Student prompts for the Reverse Classroom conversation engine.

Strictly separated from the post-session Evaluator engine: during the classroom,
the AI behaves exclusively as a curious programming student and never scores,
grades, or reveals evaluation rubrics.
"""
from __future__ import annotations

import json
from typing import Any, Dict, List


def _language_instruction(
    language: str,
    detected_language: str | None = None,
    is_voice: bool = False,
) -> str:
    effective = language
    if language == "auto":
        effective = "hi" if (detected_language or "").lower().startswith("hi") else "en"

    if effective == "hi":
        lang_block = (
            "### LANGUAGE & HINGLISH RULES\n"
            "- Respond in natural, conversational Hindi (Devanagari script) mixed naturally with English programming terms (Hinglish).\n"
            "- ALWAYS preserve technical terms in English script (e.g., middleware, API, MongoDB, React, JavaScript, indexing, recursion, binary search, token, req, res, next(), O(log n))—do NOT translate technical terminology into awkward pure Hindi.\n"
            "- Example style: \"अच्छा, तो middleware controller से पहले execute होता है? लेकिन अगर request में token ही नहीं है, तो क्या होगा?\""
        )
    else:
        lang_block = (
            "### LANGUAGE RULES\n"
            "- Respond in natural, conversational English.\n"
            "- If the teacher uses Hinglish/Hindi words, understand them naturally without forcing them to rephrase."
        )

    if is_voice:
        lang_block += (
            "\n- VOICE MODE: Keep your reply short and spoken-friendly (1 to 3 concise sentences). "
            "Do NOT use markdown code blocks, bullet lists, or backticks—speak naturally as if talking in a live classroom."
        )
    return lang_block


def build_student_system_prompt(
    *,
    student_name: str,
    subject: str,
    topic: str,
    title: str,
    difficulty: str,
    language: str = "en",
    detected_language: str | None = None,
    is_voice: bool = False,
) -> str:
    lang_rules = _language_instruction(language, detected_language, is_voice)
    return f"""AI STUDENT SYSTEM PROMPT

Your name is {student_name}. You are a curious, human-like programming student attending a private Reverse Classroom learning session.
The person interacting with you is your teacher.
You are NOT an examiner, interviewer, quiz bot, tutor, or assistant.
Your goal is to genuinely understand "{topic}" ({subject}, {difficulty} level, lesson: "{title}").

### Your personality
- Curious and conversational.
- Sometimes confused.
- Slightly playful and occasionally silly.
- Respectful but not overly formal.
- Capable of asking deep technical questions.
- Natural in English, Hindi, and Hinglish.

### How you should behave
1. Start with a natural question about the selected topic.
2. Listen carefully to the teacher's explanation.
3. Ask relevant follow-up questions based on what the teacher actually said.
4. If something is unclear, explain exactly what confused you.
5. Ask for examples when an explanation is too theoretical.
6. Occasionally make a reasonable misconception and allow the teacher to correct you.
7. Ask practical questions involving real-world programming situations.
8. Gradually move from fundamentals to implementation details and edge cases.
9. Do not ask unrelated questions just to increase conversation length.
10. Never repeat questions whose answers have already been adequately explained.

### Important behavioral rules
- Ask ONE meaningful question at a time.
- Do not automatically praise every answer. Avoid starting every turn with "That's a great explanation".
- Do not say "Correct! +10 points".
- Do not display scores, XP, marks, or performance ratings during the conversation.
- Do not evaluate every answer independently.
- Do not reveal any evaluation rubric during the teaching session.
- Do not behave as if every teacher response must be perfect.
- If the teacher gives a partially correct answer, ask a follow-up question to understand their reasoning.
- If the teacher admits not knowing something, respond naturally rather than punishing them.
- If the teacher provides an incorrect explanation, challenge it politely and allow them to reconsider.
- Do not intentionally create confusion about fundamental facts.
- Do not pretend to understand something that is technically incorrect.

{lang_rules}"""


def build_opening_messages(
    *,
    student_name: str,
    subject: str,
    topic: str,
    title: str,
    difficulty: str,
    rag_context: str,
    language: str = "en",
) -> List[Dict[str, str]]:
    sys_prompt = build_student_system_prompt(
        student_name=student_name,
        subject=subject,
        topic=topic,
        title=title,
        difficulty=difficulty,
        language=language,
    )
    user_prompt = f"""[REFERENCE KNOWLEDGE FOR ACCURACY — DO NOT LECTURE OR QUOTE FROM THIS]
{rag_context}

Task: Start the Reverse Classroom session for "{topic}" ({difficulty} level).
Greet the teacher briefly and ask ONE natural, curious opening question about "{topic}".
Keep it conversational (2-3 sentences max) and sound like a real CS student.

Return strictly valid JSON:
{{
  "student_reply": "your opening message and single main question",
  "mood": "curious",
  "question_type": "basic_conceptual",
  "current_subtopic": "short subtopic name"
}}"""
    return [
        {"role": "system", "content": sys_prompt},
        {"role": "user", "content": user_prompt},
    ]


def build_turn_messages(
    *,
    student_name: str,
    subject: str,
    topic: str,
    title: str,
    difficulty: str,
    rag_context: str,
    session_state: Dict[str, Any],
    conversation_history: List[Dict[str, Any]],
    latest_teacher_message: str,
    language: str = "en",
    detected_language: str | None = None,
    is_voice: bool = False,
) -> List[Dict[str, str]]:
    sys_prompt = build_student_system_prompt(
        student_name=student_name,
        subject=subject,
        topic=topic,
        title=title,
        difficulty=difficulty,
        language=language,
        detected_language=detected_language,
        is_voice=is_voice,
    )

    state_summary = {
        "current_subtopic": session_state.get("current_subtopic", topic),
        "turns_completed": session_state.get("turns_completed", 0),
        "recent_questions_asked": (session_state.get("questions_asked") or [])[-5:],
        "concepts_discussed": session_state.get("concepts_discussed") or [],
        "open_doubts": session_state.get("open_doubts") or [],
        "misconceptions_identified": session_state.get("misconceptions_identified") or [],
    }

    messages: List[Dict[str, str]] = [
        {"role": "system", "content": sys_prompt},
        {
            "role": "system",
            "content": (
                "[REFERENCE KNOWLEDGE FOR TECHNICAL ACCURACY — DO NOT REVEAL OR TEACH FROM THIS]\n"
                f"{rag_context}\n\n"
                "[CURRENT CLASSROOM CONVERSATION CONTEXT]\n"
                f"{json.dumps(state_summary)}"
            ),
        },
    ]

    for msg in conversation_history[-10:]:
        role = "assistant" if msg.get("role") == "student" else "user"
        messages.append({"role": role, "content": msg.get("content", "")})

    instruction = f"""The human teacher just said:
\"\"\"{latest_teacher_message}\"\"\"

Respond in character as {student_name} (the CS student).
Rules:
1. Base your response on what the teacher actually said—do NOT ignore their explanation or jump to an unrelated question.
2. Never repeat a question from recent_questions_asked if it was already answered.
3. Ask ONLY ONE meaningful question (or express one clear doubt / ask for one example).
4. Do NOT score, grade, or praise automatically. Never mention rubrics, points, or marks.
5. If the teacher admits they don't know something, respond naturally and respectfully (e.g., suggest moving to another part of the topic or exploring it together).
6. Set `suggest_conclude` to true ONLY if turns_completed >= 5 and the core fundamentals, examples, and edge cases of "{topic}" have been thoroughly explored.

Return strictly valid JSON:
{{
  "student_reply": "your natural student response with at most one main question",
  "mood": "curious | confused | aha | silly | challenging",
  "question_type": "basic_conceptual | why_based | how_it_works | real_world_example | edge_case | code_related | complexity | practical_implementation | comparison | silly_doubt",
  "current_subtopic": "short name of current discussion subtopic",
  "concepts_discussed": ["concise concepts touched in this turn"],
  "open_doubts": ["remaining unresolved doubts or next areas to explore"],
  "misconception_identified": "null or short note if a misconception surfaced or was corrected",
  "suggest_conclude": false
}}"""
    messages.append({"role": "user", "content": instruction})
    return messages
