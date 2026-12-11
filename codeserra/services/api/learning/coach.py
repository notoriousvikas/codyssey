import json
import os
from urllib.error import URLError
from urllib.request import Request, urlopen


def choose_explanation(question, correct, options):
    """The provider may select a reviewed teaching card. No learner source or free text is sent."""
    key = os.getenv("OPENAI_API_KEY")
    model = os.getenv("CODYSSEY_COACH_MODEL")
    if not key or not model:
        return options[0], "rule-based"
    body = {
        "model": model, "store": False, "max_output_tokens": 96,
        "instructions": "Select the most useful pedagogical card. Reply with one card number only.",
        "input": json.dumps({"question": question, "correct": correct, "cards": dict(enumerate(options))}),
    }
    request = Request("https://api.openai.com/v1/responses", data=json.dumps(body).encode(),
                      headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    try:
        with urlopen(request, timeout=3) as response:
            result = json.loads(response.read(48_000))
        for item in result.get("output", []):
            for content in item.get("content", []):
                value = content.get("text", "").strip()
                if content.get("type") == "output_text" and value in {str(i) for i in range(len(options))}:
                    return options[int(value)], "AI-selected"
    except (URLError, OSError, ValueError, TypeError, AttributeError):
        pass
    return options[0], "rule-based"
