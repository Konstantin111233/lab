import json
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient
from jsonschema import Draft202012Validator, FormatChecker
from sqlalchemy.engine import URL

from backend.main import create_app

CONTRACT = json.loads(
    (Path(__file__).resolve().parents[2] / "docs/openapi.json").read_text(encoding="utf-8")
)


@pytest.fixture
def client(tmp_path: Path):
    url = URL.create("sqlite+pysqlite", database=str(tmp_path / "contract.db"))
    with TestClient(create_app(str(url))) as test_client:
        yield test_client


def resolve(node: dict[str, Any]) -> dict[str, Any]:
    if "$ref" not in node:
        return node
    result = CONTRACT
    for key in node["$ref"].removeprefix("#/").split("/"):
        result = result[key]
    return result


def validate(schema: dict[str, Any], value: object) -> None:
    Draft202012Validator(
        {**schema, "components": CONTRACT["components"]}, format_checker=FormatChecker()
    ).validate(value)


def check(
    client: TestClient,
    method: str,
    path: str,
    expected: int,
    *,
    ids: dict[str, int] | None = None,
    params: dict | None = None,
    body: dict | None = None,
    example: bool = False,
):
    operation = CONTRACT["paths"][path][method.lower()]
    if example and "requestBody" in operation:
        request = operation["requestBody"]["content"]["application/json"]
        body = request["example"]
        validate(request["schema"], body)
    response = client.request(method, path.format(**(ids or {})), params=params, json=body)
    assert response.status_code == expected, response.text
    contract_response = resolve(operation["responses"][str(expected)])
    for header, definition in contract_response.get("headers", {}).items():
        validate(resolve(definition)["schema"], int(response.headers[header]))
    if expected == 204:
        assert response.content == b""
        return None
    assert response.headers["content-type"].startswith("application/json")
    payload = response.json()
    validate(contract_response["content"]["application/json"]["schema"], payload)
    return payload


def test_operation_examples(client: TestClient) -> None:
    course = check(client, "POST", "/api/courses", 201, example=True)
    assert check(client, "GET", "/api/courses", 200, params={"limit": 20, "offset": 0}) == [course]
    course_ids = {"course_id": course["id"]}
    edited = check(client, "PATCH", "/api/courses/{course_id}", 200, ids=course_ids, example=True)
    assert edited["color"] == "#15803D"

    task = check(client, "POST", "/api/tasks", 201, example=True)
    assert (task["due_at"], task["priority"], task["status"], task["description"]) == (
        "2027-01-10T15:00:00Z",
        "normal",
        "not_started",
        None,
    )
    assert check(
        client,
        "GET",
        "/api/tasks",
        200,
        params={
            "course_id": 1,
            "status": "not_started",
            "priority": "normal",
            "limit": 20,
            "offset": 0,
        },
    ) == [task]
    task_ids = {"task_id": task["id"]}
    assert (
        check(client, "PATCH", "/api/tasks/{task_id}", 200, ids=task_ids, example=True)["status"]
        == "done"
    )
    summary = check(client, "GET", "/api/summary", 200, params={"timezone": "Europe/Moscow"})
    assert summary == {
        "overdue": [],
        "today": [],
        "next_7_days": [],
        "completion_percent": 100,
        "busiest_day": None,
    }
    check(client, "DELETE", "/api/tasks/{task_id}", 204, ids=task_ids)
    check(client, "DELETE", "/api/courses/{course_id}", 204, ids=course_ids)


@pytest.mark.parametrize(
    ("method", "path", "ids", "params", "body", "status", "code"),
    [
        (
            "DELETE",
            "/api/courses/{course_id}",
            {"course_id": 999},
            None,
            None,
            404,
            "course_not_found",
        ),
        (
            "PATCH",
            "/api/tasks/{task_id}",
            {"task_id": 999},
            None,
            {"status": "done"},
            404,
            "task_not_found",
        ),
        (
            "POST",
            "/api/tasks",
            None,
            None,
            {"course_id": 999, "title": "Test", "due_at": "2027-01-10T15:00:00Z"},
            404,
            "course_not_found",
        ),
        ("GET", "/api/tasks", None, {"limit": 101}, None, 422, "validation_failed"),
        ("GET", "/api/tasks", None, {"status": "finished"}, None, 422, "validation_failed"),
        (
            "POST",
            "/api/tasks",
            None,
            None,
            {"course_id": 1, "title": "Test"},
            422,
            "validation_failed",
        ),
        (
            "POST",
            "/api/tasks",
            None,
            None,
            {"course_id": 1, "title": "Test", "due_at": "2027-01-10T15:00:00"},
            422,
            "validation_failed",
        ),
        (
            "PATCH",
            "/api/tasks/{task_id}",
            {"task_id": 1},
            None,
            {"title": None},
            422,
            "validation_failed",
        ),
        (
            "POST",
            "/api/courses",
            None,
            None,
            {"name": " ", "color": "blue"},
            422,
            "validation_failed",
        ),
        ("GET", "/api/summary", None, {"timezone": "Mars/Olympus"}, None, 422, "validation_failed"),
    ],
)
def test_error_contract(client, method, path, ids, params, body, status, code) -> None:
    assert check(client, method, path, status, ids=ids, params=params, body=body)["code"] == code


def test_course_conflicts(client: TestClient) -> None:
    course = check(client, "POST", "/api/courses", 201, example=True)
    duplicate = check(
        client, "POST", "/api/courses", 409, body={"name": " математика ", "color": "#100000"}
    )
    assert duplicate["code"] == "course_name_conflict"
    check(client, "POST", "/api/tasks", 201, example=True)
    occupied = check(
        client, "DELETE", "/api/courses/{course_id}", 409, ids={"course_id": course["id"]}
    )
    assert occupied["code"] == "course_has_tasks"
    assert len(check(client, "GET", "/api/tasks", 200)) == 1


def test_combined_filters_order_and_pages(client: TestClient) -> None:
    check(client, "POST", "/api/courses", 201, example=True)
    check(client, "POST", "/api/courses", 201, body={"name": "Физика", "color": "#15803d"})
    for title, course_id, priority in [
        ("Normal", 1, "normal"),
        ("High 1", 1, "high"),
        ("Other", 2, "high"),
        ("High 2", 1, "high"),
    ]:
        check(
            client,
            "POST",
            "/api/tasks",
            201,
            body={
                "title": title,
                "course_id": course_id,
                "priority": priority,
                "due_at": "2027-01-10T15:00:00Z",
            },
        )
    assert [
        t["title"] for t in check(client, "GET", "/api/tasks", 200, params={"course_id": 1})
    ] == ["High 1", "High 2", "Normal"]
    filters = {"course_id": 1, "status": "not_started", "priority": "high", "limit": 1}
    second = client.get("/api/tasks", params={**filters, "offset": 1})
    assert second.headers["x-total-count"] == "2"
    assert second.json()[0]["title"] == "High 2"
    assert check(client, "GET", "/api/tasks", 200, params={**filters, "offset": 2}) == []
    assert check(client, "GET", "/api/tasks", 200, params={"course_id": 999}) == []


def test_summary_calendar_and_reopen(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    from backend.services import study

    now = datetime(2026, 12, 26, 22, 30, tzinfo=UTC)
    original = study.summary
    monkeypatch.setattr(study, "summary", lambda session, zone: original(session, zone, now))
    params = {"timezone": "Europe/Moscow"}
    assert check(client, "GET", "/api/summary", 200, params=params)["completion_percent"] == 0
    check(client, "POST", "/api/courses", 201, example=True)
    local = now.astimezone(ZoneInfo(params["timezone"]))
    for name, hours in [
        ("Yesterday", -2),
        ("Today overdue", -1),
        ("Today", 5),
        ("Tomorrow", 25),
        ("Outside", 8 * 24),
    ]:
        check(
            client,
            "POST",
            "/api/tasks",
            201,
            body={
                "title": name,
                "course_id": 1,
                "due_at": (local + timedelta(hours=hours)).isoformat(),
            },
        )
    summary = check(client, "GET", "/api/summary", 200, params=params)
    assert [t["title"] for t in summary["overdue"]] == ["Yesterday", "Today overdue"]
    assert [t["title"] for t in summary["today"]] == ["Today overdue", "Today"]
    assert [t["title"] for t in summary["next_7_days"]] == ["Tomorrow"]
    assert summary["busiest_day"] == {"date": "2026-12-28", "task_count": 1}
    task_ids = {"task_id": summary["overdue"][1]["id"]}
    check(client, "PATCH", "/api/tasks/{task_id}", 200, ids=task_ids, body={"status": "done"})
    updated = check(client, "GET", "/api/summary", 200, params=params)
    assert updated["completion_percent"] == 20 and len(updated["overdue"]) == 1
    assert (
        check(
            client,
            "PATCH",
            "/api/tasks/{task_id}",
            200,
            ids=task_ids,
            body={"status": "in_progress"},
        )["status"]
        == "in_progress"
    )


def test_published_contract(client: TestClient) -> None:
    assert client.get("/openapi.json").json() == CONTRACT


@pytest.mark.parametrize(
    "changes",
    [
        {"course_id": True},
        {"course_id": "1"},
        {"due_at": "0001-01-01T00:00:00+05:00"},
        {"due_at": "9999-12-31T23:59:59Z"},
    ],
)
def test_invalid_task_values(client: TestClient, changes: dict) -> None:
    example = CONTRACT["paths"]["/api/tasks"]["post"]["requestBody"]["content"]["application/json"][
        "example"
    ]
    check(client, "POST", "/api/tasks", 422, body={**example, **changes})


def test_query_integers_beyond_sqlite_range(client: TestClient) -> None:
    large = 2**63
    check(client, "POST", "/api/courses", 201, example=True)
    check(client, "POST", "/api/tasks", 201, example=True)
    for path in ("/api/tasks", "/api/courses"):
        response = client.get(path, params={"offset": large})
        assert (response.status_code, response.json(), response.headers["X-Total-Count"]) == (
            200,
            [],
            "1",
        )
    filtered = client.get("/api/tasks", params={"course_id": large})
    assert (filtered.status_code, filtered.json(), filtered.headers["X-Total-Count"]) == (
        200,
        [],
        "0",
    )
    check(client, "DELETE", "/api/courses/{course_id}", 404, ids={"course_id": large})
    check(client, "DELETE", "/api/tasks/{task_id}", 404, ids={"task_id": large})
