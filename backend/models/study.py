from datetime import datetime

from sqlalchemy import CheckConstraint, ForeignKey, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Course(Base):
    __tablename__ = "courses"
    __table_args__ = (CheckConstraint("length(name) BETWEEN 1 AND 100"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    name_key: Mapped[str] = mapped_column(unique=True)
    color: Mapped[str] = mapped_column(String(7))


class Task(Base):
    __tablename__ = "tasks"
    __table_args__ = (
        CheckConstraint("length(title) BETWEEN 1 AND 200"),
        CheckConstraint("description IS NULL OR length(description) <= 2000"),
        CheckConstraint("priority IN ('low', 'normal', 'high')"),
        CheckConstraint("status IN ('not_started', 'in_progress', 'done')"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id", ondelete="RESTRICT"), index=True
    )
    title: Mapped[str] = mapped_column(String(200))
    due_at: Mapped[datetime] = mapped_column(index=True)
    priority: Mapped[str] = mapped_column(String(6), server_default="normal")
    status: Mapped[str] = mapped_column(String(11), server_default="not_started")
    description: Mapped[str | None] = mapped_column(String(2000))
