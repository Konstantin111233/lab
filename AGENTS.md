# Правила проекта StudyFlow

## Команды

- Из корня: `py -3.12 -m venv .venv`, затем `.\.venv\Scripts\python.exe -m pip install -e ".[dev]"`.
- Запуск API: `.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --port 8000`.
- Тесты: `.\.venv\Scripts\python.exe -m pytest -q`.
- Линт и формат: `.\.venv\Scripts\python.exe -m ruff check backend tests` и `.\.venv\Scripts\python.exe -m ruff format --check backend tests`.
- Из `frontend/`: `npm.cmd ci`, `npm.cmd run dev`, `npm.cmd run typecheck`, `npm.cmd run build`.
- Перед коммитом запускай pytest, обе проверки Ruff, проверку типов и сборку фронтенда.
- В OpenCode для этих пяти проверок используй `/test`. Подробности — в [стандартах разработки](docs/development-standards.md).

## Структура проекта

- `backend/main.py` подключает роутер с префиксом `/api`. `GET /api/health` отвечает без обращения к базе.
- `backend/config.py` читает `DATABASE_URL` из окружения. `models/`, `schemas/`, `services/` и `repository/` пока содержат только маркеры пакетов.
- `frontend/src/` — React 18 и TypeScript. `api/client.ts` задаёт базовый URL из `VITE_API_URL`; стартовый экран не обращается к API.
- `tests/test_smoke.py` проверяет health-check через `TestClient`. Зависимости Python и настройки проверок — в `pyproject.toml`.

## Соглашения об именовании

- Python: функции, переменные и модули — `snake_case`, классы — `PascalCase`.
- TypeScript: переменные и функции — `camelCase`, компоненты, их файлы и типы — `PascalCase`.
- Маршруты коллекций — во множественном числе, сегменты URL — в `kebab-case`: `/api/tasks`, `/api/courses`.

## Стиль кода

- Python: до 100 символов в строке, двойные кавычки, аннотации типов у публичных функций.
- TypeScript: `strict: true`, без `any` без явной причины. Типы храни рядом с кодом, общие — в `frontend/src/types/`, когда они появятся.

## Формат ответов агента

- Отвечай на русском. Перед правками показывай план из 3–5 пунктов и жди согласования.
- Если задача неоднозначна, уточни её до правок. После работы назови изменённые файлы, команды и фактические результаты проверок.
- Добавляй тесты вместе с новой логикой. Не меняй файлы вне `backend/`, `frontend/` и `tests/` без явной просьбы.

## Ограничения

- Используй SQLite через SQLAlchemy 2.0. Не используй функции, специфичные для PostgreSQL.
- Не добавляй ORM-миграции: когда появятся модели, схема будет создаваться из них при старте. Сейчас таблиц нет.
- Не добавляй внешние зависимости без согласования. Не меняй `course/`, не публикуй изменения на GitHub без разрешения.
