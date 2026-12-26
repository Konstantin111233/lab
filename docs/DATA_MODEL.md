# Модель данных StudyFlow

Две сущности: одна дисциплина связана со многими заданиями; у каждого задания ровно одна дисциплина. Сводка считается из `tasks`. Отдельных таблиц пользователей и сводок нет.

| Таблица | Поля и ограничения | Основание |
|---|---|---|
| `courses` | `id` — целочисленный PK; `name` — 1–100 символов после обрезки; `name_key` — уникальный внутренний ключ; `color` — обязательный `#RRGGBB` | FR-001, FR-002 |
| `tasks` | `id` — целочисленный PK; `course_id` — обязательный FK; `title` — 1–200 символов после обрезки; `due_at` — обязательный момент в UTC; `priority` — `low`, `normal` или `high`, по умолчанию `normal`; `status` — `not_started`, `in_progress` или `done`, по умолчанию `not_started`; `description` — `null` или строка до 2000 символов | FR-003…FR-009 |

Сервис получает `name_key` через `name.strip().casefold()` при создании и изменении. Уникальность обеспечивает БД, включая совпадения кириллицы: встроенный SQLite `NOCASE` для этого не подходит. Ключ в API не отдаётся. `due_at` хранится как UTC без маркера зоны в SQLite: на записи сервис переводит момент в UTC, на чтении восстанавливает UTC перед сериализацией.

FK использует `ON DELETE RESTRICT`; включаем `PRAGMA foreign_keys=ON` для каждого соединения. Сервис возвращает `409` при попытке удалить дисциплину с заданиями и обрабатывает ошибки ограничения после отката транзакции. Каскадного удаления нет. Индексы по `course_id` и `due_at` нужны для связи, фильтра дисциплины и выборок по срокам; дополнительных индексов пока не вводим.

## Проект моделей SQLAlchemy 2.0

Код ниже — проект для `backend/models/`. На этом этапе он показан в документации и не подключён к приложению.

```python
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
```

Pydantic проверяет цвет, поля и дедлайн до записи; `String(n)` в SQLite сам по себе не ограничивает длину. Схема создаётся из моделей при запуске; миграции не нужны для первой версии.
