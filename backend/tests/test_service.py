from collections.abc import Iterator
from datetime import UTC, date, datetime
from pathlib import Path

import pytest
from pydantic import ValidationError
from sqlalchemy.engine import URL
from sqlalchemy.orm import Session

from backend.models.study import Base
from backend.repository.database import build_engine
from backend.schemas.study import CourseCreate, TaskCreate, TaskPatch
from backend.services import study
from backend.services.errors import StudyError


@pytest.fixture
def session(tmp_path: Path) -> Iterator[Session]:
    engine = build_engine(URL.create("sqlite", database=str(tmp_path / "service.db")))
    try:
        Base.metadata.create_all(engine)
        with Session(engine, expire_on_commit=False) as db:
            yield db
    finally:
        engine.dispose()


def add_course(session: Session, name: str = "Математика") -> int:
    return study.create_course(session, CourseCreate(name=name, color="#2563EB")).id


def task_input(course: int, title: str, due_at: str = "2027-01-02T18:00:00+03:00") -> TaskCreate:
    return TaskCreate.model_validate({"course_id": course, "title": title, "due_at": due_at})


def test_create_and_title_boundary(session: Session) -> None:
    task = study.create_task(session, task_input(add_course(session), "а" * 200))
    assert len(task.title) == 200 and task.status == "not_started" and task.priority == "normal"
    assert task.due_at == datetime(2027, 1, 2, 15)


@pytest.mark.parametrize("title", [" ", "а" * 201, "\0Название"])
def test_invalid_titles(title: str) -> None:
    with pytest.raises(ValidationError):
        task_input(1, title)


def test_filters_order_and_page(session: Session) -> None:
    first, second = add_course(session), add_course(session, "Физика")
    late = study.create_task(session, task_input(first, "Позже", "2027-01-04T15:00:00Z"))
    early = study.create_task(session, task_input(first, "Раньше"))
    other = study.create_task(session, task_input(second, "Другая дисциплина"))
    study.update_task(session, early.id, TaskPatch(status="in_progress"))
    for course, status, expected in (
        (first, None, [early.id, late.id]),
        (second, None, [other.id]),
        (first, "in_progress", [early.id]),
    ):
        rows, total = study.tasks(session, course, status, None, 20, 0)
        assert [row.id for row in rows] == expected and total == len(expected)
    assert study.tasks(session, first, None, None, 20, 10) == ([], 2)
    with pytest.raises(StudyError) as error:
        study.tasks(session, first, None, None, 101, 0)
    assert error.value.status == 422


def test_find_and_delete_missing_task(session: Session) -> None:
    task = study.create_task(session, task_input(add_course(session), "Задание"))
    study.delete_task(session, task.id)
    for operation in (study.require_task, study.delete_task):
        with pytest.raises(StudyError) as error:
            operation(session, task.id)
        assert error.value.code == "task_not_found"
        session.rollback()


def test_busiest_day_tie_and_empty_window(session: Session) -> None:
    course = add_course(session)
    first = study.create_task(session, task_input(course, "Первое"))
    second = study.create_task(session, task_input(course, "Второе", "2027-01-03T22:30:00Z"))
    task_ids = (first.id, second.id)
    now = datetime(2027, 1, 1, 12, tzinfo=UTC)
    busiest = study.summary(session, "Europe/Moscow", now)["busiest_day"]
    assert busiest is not None and busiest.date == date(2027, 1, 2) and busiest.task_count == 1
    session.rollback()
    for task_id in task_ids:
        study.update_task(session, task_id, TaskPatch(status="done"))
    result = study.summary(session, "Europe/Moscow", now)
    assert result["busiest_day"] is None and result["completion_percent"] == 100
