from datetime import UTC, date, datetime
from typing import Annotated, Literal

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Color = Annotated[str, Field(pattern=r"^#[0-9A-Fa-f]{6}$")]
Description = Annotated[str, Field(max_length=2000)]
RecordId = Annotated[int, Field(gt=0, strict=True)]
Priority = Literal["low", "normal", "high"]
Status = Literal["not_started", "in_progress", "done"]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")

    @field_validator("name", "title", check_fields=False)
    @classmethod
    def reject_null_character(cls, value: str | None) -> str | None:
        if value is not None and "\0" in value:
            raise ValueError("Название содержит недопустимый символ")
        return value

    @field_validator("due_at", mode="before", check_fields=False)
    @classmethod
    def require_date_time(cls, value: object) -> object:
        if not isinstance(value, str) or "T" not in value:
            raise ValueError("Укажите дату и время со смещением часового пояса")
        return value

    @field_validator("due_at", check_fields=False)
    @classmethod
    def check_deadline_range(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        try:
            utc_day = value.astimezone(UTC).date()
        except OverflowError as exc:
            raise ValueError("Дедлайн за пределами поддерживаемых дат") from exc
        if utc_day in (date.min, date.max):
            raise ValueError("Дедлайн за пределами поддерживаемых дат")
        return value


class Patch(Input):
    @model_validator(mode="before")
    @classmethod
    def check_fields_to_update(cls, values: object) -> object:
        if isinstance(values, dict):
            if not values:
                raise ValueError("Укажите хотя бы одно поле")
            if any(value is None and key != "description" for key, value in values.items()):
                raise ValueError("Обязательное поле нельзя очистить")
        return values


class CourseCreate(Input):
    name: Name
    color: Color


class CoursePatch(Patch):
    name: Name | None = None
    color: Color | None = None


class CourseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    color: str


class TaskCreate(Input):
    course_id: RecordId
    title: Title
    due_at: AwareDatetime
    priority: Priority = "normal"
    description: Description | None = None


class TaskPatch(Patch):
    course_id: RecordId | None = None
    title: Title | None = None
    due_at: AwareDatetime | None = None
    priority: Priority | None = None
    status: Status | None = None
    description: Description | None = None


class TaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    course_id: int
    title: str
    due_at: datetime
    priority: Priority
    status: Status
    description: str | None

    @field_validator("due_at")
    @classmethod
    def restore_utc(cls, value: datetime) -> datetime:
        return value.replace(tzinfo=UTC) if value.tzinfo is None else value


class BusiestDayOut(BaseModel):
    date: date
    task_count: Annotated[int, Field(ge=1)]


class SummaryOut(BaseModel):
    overdue: list[TaskOut]
    today: list[TaskOut]
    next_7_days: list[TaskOut]
    completion_percent: Annotated[int, Field(ge=0, le=100)]
    busiest_day: BusiestDayOut | None
