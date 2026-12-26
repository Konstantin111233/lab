from typing import Annotated

from fastapi import APIRouter, Path, Query, Response

from backend.repository.database import Database
from backend.schemas.study import (
    CourseCreate,
    CourseOut,
    CoursePatch,
    Priority,
    Status,
    SummaryOut,
    TaskCreate,
    TaskOut,
    TaskPatch,
)
from backend.services import study

router = APIRouter()
Id = Annotated[int, Path(gt=0)]
Limit = Annotated[int, Query(ge=1, le=100)]
Offset = Annotated[int, Query(ge=0)]


@router.get("/health")
def health_check() -> dict[str, str]:
    """Проверяет, что API отвечает."""
    return {"status": "ok"}


@router.get("/courses", response_model=list[CourseOut], operation_id="listCourses")
def list_courses(db: Database, response: Response, limit: Limit = 20, offset: Offset = 0) -> list:
    """FR-001: список дисциплин."""
    records, count = study.courses(db, limit, offset)
    response.headers["X-Total-Count"] = str(count)
    return records


@router.post("/courses", status_code=201, response_model=CourseOut, operation_id="createCourse")
def create_course(db: Database, body: CourseCreate) -> CourseOut:
    """FR-001: создание дисциплины."""
    return CourseOut.model_validate(study.create_course(db, body))


@router.patch("/courses/{course_id}", response_model=CourseOut, operation_id="updateCourse")
def update_course(db: Database, course_id: Id, body: CoursePatch) -> CourseOut:
    """FR-002: изменение дисциплины."""
    return CourseOut.model_validate(study.update_course(db, course_id, body))


@router.delete("/courses/{course_id}", status_code=204, operation_id="deleteCourse")
def delete_course(db: Database, course_id: Id) -> Response:
    """FR-002: удаление дисциплины без заданий."""
    study.delete_course(db, course_id)
    return Response(status_code=204)


@router.get("/tasks", response_model=list[TaskOut], operation_id="listTasks")
def list_tasks(
    db: Database,
    response: Response,
    course_id: Annotated[int | None, Query(gt=0)] = None,
    status: Status | None = None,
    priority: Priority | None = None,
    limit: Limit = 20,
    offset: Offset = 0,
) -> list:
    """FR-005, FR-006, FR-007: фильтрация, сортировка и пагинация заданий."""
    records, count = study.tasks(db, course_id, status, priority, limit, offset)
    response.headers["X-Total-Count"] = str(count)
    return records


@router.post("/tasks", status_code=201, response_model=TaskOut, operation_id="createTask")
def create_task(db: Database, body: TaskCreate) -> TaskOut:
    """FR-003: создание задания."""
    return TaskOut.model_validate(study.create_task(db, body))


@router.patch("/tasks/{task_id}", response_model=TaskOut, operation_id="updateTask")
def update_task(db: Database, task_id: Id, body: TaskPatch) -> TaskOut:
    """FR-004: изменение полей или статуса."""
    return TaskOut.model_validate(study.update_task(db, task_id, body))


@router.delete("/tasks/{task_id}", status_code=204, operation_id="deleteTask")
def delete_task(db: Database, task_id: Id) -> Response:
    """FR-004: удаление задания."""
    study.delete_task(db, task_id)
    return Response(status_code=204)


@router.get("/summary", response_model=SummaryOut, operation_id="getSummary")
def get_summary(db: Database, timezone: Annotated[str, Query(min_length=1)]) -> SummaryOut:
    """FR-008, FR-009: сводка и самый загруженный день по местному календарю."""
    return SummaryOut.model_validate(study.summary(db, timezone))
