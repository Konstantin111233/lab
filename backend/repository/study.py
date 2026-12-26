from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from backend.models.study import Course, Task

SQLITE_MAX_INTEGER = 2**63 - 1


def list_courses(session: Session, limit: int, offset: int) -> tuple[list[Course], int]:
    count = session.scalar(select(func.count(Course.id))) or 0
    if offset >= count:
        return [], count
    query = select(Course).order_by(Course.id).offset(offset).limit(limit)
    return list(session.scalars(query)), count


def task_order() -> tuple:
    rank = case({"high": 0, "normal": 1, "low": 2}, value=Task.priority)
    return Task.due_at, rank, Task.id


def list_tasks(
    session: Session,
    course_id: int | None,
    status: str | None,
    priority: str | None,
    limit: int,
    offset: int,
) -> tuple[list[Task], int]:
    if course_id is not None and course_id > SQLITE_MAX_INTEGER:
        return [], 0
    filters = []
    for column, value in (
        (Task.course_id, course_id),
        (Task.status, status),
        (Task.priority, priority),
    ):
        if value is not None:
            filters.append(column == value)
    count = session.scalar(select(func.count(Task.id)).where(*filters)) or 0
    if offset >= count:
        return [], count
    query = select(Task).where(*filters).order_by(*task_order()).offset(offset).limit(limit)
    return list(session.scalars(query)), count


def all_tasks(session: Session) -> list[Task]:
    return list(session.scalars(select(Task).order_by(*task_order())))


def get_course(session: Session, course_id: int) -> Course | None:
    if course_id > SQLITE_MAX_INTEGER:
        return None
    return session.get(Course, course_id)


def get_task(session: Session, task_id: int) -> Task | None:
    if task_id > SQLITE_MAX_INTEGER:
        return None
    return session.get(Task, task_id)


def save(session: Session, record: Course | Task) -> None:
    session.add(record)
    session.flush()


def delete(session: Session, record: Course | Task) -> None:
    session.delete(record)
    session.flush()
