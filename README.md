# StudyFlow

StudyFlow — учебный трекер дедлайнов. В прототипе можно вести дисциплины и задания, менять статусы, применять фильтры и смотреть сводку по срокам.

Стек: Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic v2, SQLite, React 18, TypeScript и Vite.

## Запуск на Windows

Бэкенд, команды из корня проекта:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --port 8000
```

API: <http://127.0.0.1:8000/api/health>. Документация: <http://127.0.0.1:8000/docs>.

Фронтенд, команды в отдельном терминале:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

По умолчанию Vite открывает приложение на <http://localhost:5173>.

## Запуск в Docker

Задайте собственный `SECRET_KEY` в окружении или в локальном `.env`, созданном из `.env.example`. Production не принимает пустое значение или заглушку. Затем выполните `docker compose up -d --build --wait` из корня. Интерфейс: <http://127.0.0.1:8080>; API: <http://127.0.0.1:8000/docs>.

Docker хранит SQLite в именованном томе. Обычный `docker compose down` сохраняет этот том. Локальный `studyflow.db` не копируется в контейнер и остаётся на месте. Для запуска интерфейса используйте стандартный префикс `/api`.

## Лабораторные работы

- [ЛР №5 — настройка агентной среды и каркас проекта](docs/lab5.md).
- [ЛР №6 — отчёт для преподавателя](docs/lab6.md).
  - [PRD](docs/PRD.md) · [Матрица трассируемости](docs/TRACEABILITY.md) · [Модель данных](docs/DATA_MODEL.md)
  - [API](docs/API.md) · [OpenAPI 3.1](docs/openapi.json) · [Экраны](docs/SCREENS.md)
  - [Архитектура](docs/ARCHITECTURE.md) · [ADR по SQLite](docs/adr/0001-sqlite.md) · [Эксперимент](docs/experiment.md)
- [Журнал промптов](docs/prompts.md).
- [ЛР №7 — дизайн, бэкенд и фронтенд](docs/lab7.md).
  - [Итоговый отчёт](docs/reviews/lr7-report.md) · [Ревью бэкенда](docs/reviews/lr7-backend.md) · [Сценарии в браузере](docs/reviews/lr7-manual.md)
- [ЛР №8 — развёртывание и сопровождение](docs/lab8.md) — части 1–3.
