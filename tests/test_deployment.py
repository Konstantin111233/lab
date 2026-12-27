import json

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from backend.config import Settings
from backend.main import create_app


@pytest.mark.parametrize("secret", [None, "change-me", " "])
def test_production_requires_secret(secret: str | None) -> None:
    with pytest.raises(ValidationError, match="SECRET_KEY"):
        Settings(_env_file=None, app_env="production", secret_key=secret)


def test_request_logs_without_user_data(monkeypatch, capsys) -> None:
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SECRET_KEY", "test-only-config-value")
    monkeypatch.setenv("LOG_LEVEL", "INFO")
    marker = "Иван Петров, ivan@example.com"
    with TestClient(create_app("sqlite:///:memory:")) as client:
        course = client.post("/api/courses", json={"name": "Тест", "color": "#0066AA"}).json()
        response = client.post(
            "/api/tasks",
            json={"title": marker, "course_id": course["id"], "due_at": "2027-01-03T12:00:00Z"},
        )
        assert response.status_code == 201
        assert response.json()["title"] == marker
        identifier = response.headers["X-Request-ID"]

        def fail(*_args, **_kwargs):
            raise RuntimeError(marker)

        monkeypatch.setattr("backend.services.study.tasks", fail)
        fault = client.get("/api/tasks", params={"marker": marker})
        assert fault.status_code == 500 and fault.json()["code"] == "internal_error"
        assert fault.headers["X-Request-ID"]

    output = capsys.readouterr().err
    assert "ivan@example.com" not in output and "Иван Петров" not in output
    events = [json.loads(line) for line in output.splitlines()]
    created = next(event for event in events if event["request_id"] == identifier)
    assert created["path"] == "/api/tasks" and created["status"] == 201
    assert created["method"] == "POST" and created["duration_ms"] >= 0
    assert "RuntimeError" in events[-1]["traceback"]
