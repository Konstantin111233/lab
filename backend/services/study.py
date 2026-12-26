from datetime import UTC, datetime, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.models.study import Course, Task
from backend.repository import study as repo
from backend.schemas.study import CourseCreate, CoursePatch, TaskCreate, TaskPatch
from backend.services.errors import StudyError


def courses(session: Session, limit: int, offset: int) -> tuple[list[Course], int]:
    """FR-001: список дисциплин."""
    return repo.list_courses(session, limit, offset)


def create_course(session: Session, data: CourseCreate) -> Course:
    """FR-001: создание дисциплины с уникальным названием."""
    course = Course(**data.model_dump(), name_key=data.name.casefold())
    try:
        with session.begin():
            repo.save(session, course)
    except IntegrityError as exc:
        raise name_conflict() from exc
    return course


def update_course(session: Session, course_id: int, data: CoursePatch) -> Course:
    """FR-002: частичное обновление дисциплины."""
    try:
        with session.begin():
            course = require_course(session, course_id)
            for key, value in data.model_dump(exclude_unset=True).items():
                setattr(course, key, value)
            course.name_key = course.name.casefold()
            repo.save(session, course)
    except IntegrityError as exc:
        raise name_conflict() from exc
    return course


def delete_course(session: Session, course_id: int) -> None:
    """FR-002: удаление дисциплины без заданий."""
    try:
        with session.begin():
            repo.delete(session, require_course(session, course_id))
    except IntegrityError as exc:
        raise StudyError(409, "course_has_tasks", "Сначала удалите или перенесите задания") from exc


def require_course(session: Session, course_id: int) -> Course:
    course = repo.get_course(session, course_id)
    if course is None:
        raise StudyError(404, "course_not_found", "Дисциплина не найдена")
    return course


def name_conflict() -> StudyError:
    return StudyError(409, "course_name_conflict", "Дисциплина с таким названием уже есть")


def tasks(
    session: Session,
    course_id: int | None,
    status: str | None,
    priority: str | None,
    limit: int,
    offset: int,
) -> tuple[list[Task], int]:
    """FR-005, FR-006, FR-007: фильтры, порядок и страницы списка."""
    return repo.list_tasks(session, course_id, status, priority, limit, offset)


def create_task(session: Session, data: TaskCreate) -> Task:
    """FR-003: новое задание со статусом «Не начато»."""
    values = data.model_dump()
    values["due_at"] = utc_for_storage(data.due_at)
    task = Task(**values)
    with session.begin():
        require_course(session, data.course_id)
        repo.save(session, task)
    return task


def update_task(session: Session, task_id: int, data: TaskPatch) -> Task:
    """FR-004: изменение полей и свободное переключение статусов."""
    values = data.model_dump(exclude_unset=True)
    if data.due_at is not None:
        values["due_at"] = utc_for_storage(data.due_at)
    with session.begin():
        task = require_task(session, task_id)
        if data.course_id is not None:
            require_course(session, data.course_id)
        for key, value in values.items():
            setattr(task, key, value)
        repo.save(session, task)
    return task


def delete_task(session: Session, task_id: int) -> None:
    """FR-004: удаление задания."""
    with session.begin():
        repo.delete(session, require_task(session, task_id))


def require_task(session: Session, task_id: int) -> Task:
    task = repo.get_task(session, task_id)
    if task is None:
        raise StudyError(404, "task_not_found", "Задание не найдено")
    return task


def utc_for_storage(value: datetime) -> datetime:
    return value.astimezone(UTC).replace(tzinfo=None)


def summary(session: Session, zone_name: str, now: datetime | None = None) -> dict:
    """FR-008: группы дедлайнов и процент по всем заданиям."""
    try:
        zone = ZoneInfo(zone_name)
    except (ZoneInfoNotFoundError, ValueError) as exc:
        raise StudyError(422, "validation_failed", "Неизвестный часовой пояс") from exc

    now = now or datetime.now(UTC)
    dates = now.astimezone(zone).date()
    last_day = dates + timedelta(days=7)
    records = repo.all_tasks(session)
    overdue, today, next_7_days = [], [], []
    done = 0
    for task in records:
        if task.status == "done":
            done += 1
            continue
        due = task.due_at.replace(tzinfo=UTC)
        local_date = due.astimezone(zone).date()
        if due < now:
            overdue.append(task)
        if local_date == dates:
            today.append(task)
        elif dates < local_date <= last_day:
            next_7_days.append(task)
    total = len(records)
    # FR-009 (Should): самый загруженный день добавится после прототипа.
    return {
        "overdue": overdue,
        "today": today,
        "next_7_days": next_7_days,
        "completion_percent": (200 * done + total) // (2 * total) if total else 0,
    }
