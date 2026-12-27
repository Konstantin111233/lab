# Контракт REST API StudyFlow

Машиночитаемый контракт: [openapi.json](openapi.json), OpenAPI 3.1. Пути по умолчанию начинаются с `/api`; авторизации нет.

- `GET /api/health` — HTTP 200 и `{status, version, uptime_seconds, timestamp}`. БД не проверяется.
- `GET /api/health/ready` — HTTP 200 с `{status: "ok", database: "ok"}` или 503 с `{status: "degraded", database: "error"}`.
- Ответ содержит `X-Request-ID`. Если клиент передал UUID, он используется для корреляции; иначе сервер создаёт новый.

| Метод и путь | FR | Запрос | Успех |
|---|---|---|---|
| `GET /api/courses` | FR-001 | `limit`, `offset` | `200`, массив дисциплин, `X-Total-Count` |
| `POST /api/courses` | FR-001 | `name`, `color` | `201`, дисциплина |
| `PATCH /api/courses/{course_id}` | FR-002 | Одно или оба поля `name`, `color` | `200`, обновлённая дисциплина |
| `DELETE /api/courses/{course_id}` | FR-002 | ID в пути | `204`, без тела |
| `GET /api/tasks` | FR-005…FR-007 | `course_id`, `status`, `priority`, `limit`, `offset` | `200`, массив заданий, `X-Total-Count` |
| `POST /api/tasks` | FR-003 | `title`, `course_id`, `due_at`; необязательные `description`, `priority` | `201`, задание |
| `PATCH /api/tasks/{task_id}` | FR-004 | Хотя бы одно поле задания; можно изменить и `status` | `200`, обновлённое задание |
| `DELETE /api/tasks/{task_id}` | FR-004 | ID в пути | `204`, без тела |
| `GET /api/summary` | FR-008, FR-009 | `timezone` — IANA-зона браузера, например `Europe/Moscow` | `200`, группы заданий, процент, загруженный день или `null` |

## Общие правила

- Идентификаторы — положительные целые. `limit` — 1–100, по умолчанию 20; `offset` — от 0, по умолчанию 0. `X-Total-Count` считается до разбиения на страницы, после фильтрации. Корректный фильтр по неизвестному `course_id` возвращает `[]`, а создание или перенос задания в неизвестную дисциплину — `404`.
- Фильтры задания соединяются через «И». Порядок: `due_at` по возрастанию, затем `high`, `normal`, `low`, затем `id` по возрастанию. Дисциплины в списке упорядочены по ID.
- На входе `due_at` — дата и время со смещением или `Z`; на выходе — UTC с `Z`. Нет `null` для обязательных полей. `description: null` при `PATCH` очищает описание, пропущенное поле остаётся прежним.
- В сводке `overdue`, `today` и `next_7_days` — массивы заданий, в том же порядке, что список. Сводка не зависит от фильтров главного экрана. Границы считаются по местным полуночам в `timezone`, а не прибавлением 24 часов в UTC. `completion_percent` — целое 0–100; `busiest_day` — `{date, task_count}` или `null`. Загруженный день (FR-009, Should) обязателен для итоговой версии, минимальный прототип может не возвращать это поле.
- Ответы с ошибками содержат ровно `detail` и `code`. Общие коды: `validation_failed` (`422`), `course_not_found` / `task_not_found` (`404`), `course_name_conflict` / `course_has_tasks` (`409`), `internal_error` (`500`). Неизвестная зона — `422`. Внутренние ошибки пользователю не выводятся.

## Примеры

```text
POST /api/courses
{"name":"Математика","color":"#2563EB"}

POST /api/tasks
{"title":"Лабораторная №6","course_id":1,"due_at":"2027-01-10T18:00:00+03:00"}

GET /api/tasks?course_id=1&status=not_started&priority=normal&limit=20&offset=0

PATCH /api/tasks/1
{"status":"done"}

GET /api/summary?timezone=Europe%2FMoscow
```

При удалении дисциплины с заданиями: `409 {"detail":"Сначала удалите или перенесите задания","code":"course_has_tasks"}`.

Валидация из корня: `python -m openapi_spec_validator docs/openapi.json` (в окружении с `openapi-spec-validator`).
