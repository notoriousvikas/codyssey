from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from learning import coach, main
from learning.curriculum import EXERCISE


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("CODYSSEY_LEARNING_DB", str(tmp_path / "test.sqlite3"))
    monkeypatch.delenv("CODYSSEY_COACH_MODEL", raising=False)
    main.requests.clear()
    with TestClient(main.app, headers={"X-Codyssey-Learner": str(uuid4())}) as instance:
        yield instance


def test_visible_failure_and_progressive_hint(client):
    attempt = client.post("/api/learning/run", json={"source": EXERCISE["starter"]}).json()
    assert attempt["stdout"] == "4\n8\n15\n16"
    assert attempt["status"] == "index_error" and attempt["line"] == 4
    assert attempt["hiddenPassed"] is None
    endpoint = f"/api/learning/attempt/{attempt['attemptId']}/hint"
    hints = [client.post(endpoint).json() for _ in range(4)]
    assert [hint["tier"] for hint in hints] == [1, 2, 3, 3]
    assert "after 3" in hints[0]["message"] and hints[3]["exhausted"] is True
    assert client.post(endpoint, headers={"X-Codyssey-Learner": str(uuid4())}).status_code == 404


def test_submission_and_server_owned_completion(client):
    for question, value in [("first", 0), ("last", 3), ("empty", 0)]:
        response = client.post("/api/learning/answer", json={"question": question, "value": value})
        assert response.json()["correct"] is True
    hardcoded = client.post("/api/learning/run", json={"source": "print(4)\nprint(8)\nprint(15)\nprint(16)", "submit": True}).json()
    assert hardcoded["publicPassed"] and hardcoded["hiddenPassed"] is False
    assert not hardcoded["progress"]["lessonComplete"]
    fixed = EXERCISE["starter"].replace(" + 1", "")
    result = client.post("/api/learning/run", json={"source": fixed, "submit": True}).json()
    assert result["hiddenPassed"] is True
    assert result["progress"]["lessonComplete"] is True
    assert set(result) == {"status", "stdout", "stderr", "line", "durationMs", "executionId",
                           "attemptId", "publicPassed", "hiddenPassed", "progress"}
    assert client.get("/api/learning/progress").json()["lessonComplete"]
    assert not client.get("/api/learning/progress", headers={"X-Codyssey-Learner": str(uuid4())}).json()["lessonComplete"]


@pytest.mark.parametrize(("source", "status"), [
    ("for:", "syntax_error"),
    ("print(unknown)", "name_error"),
    ("print(nums[4])", "index_error"),
    ("print(len(7))", "type_error"),
    ("for i in range(0, 5, 0):\n    print(i)", "value_error"),
    ("for i in range(10000):\n    print(i)", "resource_limit"),
    ("import math", "unsupported"),
    ("while True:\n    print(1)", "unsupported"),
])
def test_evaluator_boundaries(client, source, status):
    response = client.post("/api/learning/run", json={"source": source})
    assert response.status_code == 200
    assert response.json()["status"] == status


def test_request_limits_and_invalid_answer(client):
    assert client.post("/api/learning/run", content=b"x" * 13_000).status_code == 413
    assert client.post("/api/learning/run", json={"source": "x" * 4100}).status_code == 422
    answer = client.post("/api/learning/answer", json={"question": "first", "value": 1}).json()
    assert not answer["correct"] and answer["progress"]["checks"] == []
    assert answer["mode"] == "rule-based"


def test_provider_can_select_a_card_but_cannot_supply_new_text(monkeypatch):
    import json
    from io import BytesIO

    monkeypatch.setenv("OPENAI_API_KEY", "test-value")
    monkeypatch.setenv("CODYSSEY_COACH_MODEL", "test-model")

    def reply(text):
        def request(req, timeout):
            body = json.loads(req.data)
            assert body["store"] is False and timeout == 3
            assert json.loads(body["input"]) == {
                "question": "first", "correct": False, "cards": {"0": "First card", "1": "Second card"}
            }
            return BytesIO(json.dumps({"output": [{"content": [{"type": "output_text", "text": text}]}]}).encode())
        return request

    monkeypatch.setattr(coach, "urlopen", reply("1"))
    assert coach.choose_explanation("first", False, ["First card", "Second card"]) == ("Second card", "AI-selected")
    monkeypatch.setattr(coach, "urlopen", reply("Free-form text"))
    assert coach.choose_explanation("first", False, ["First card", "Second card"]) == ("First card", "rule-based")
