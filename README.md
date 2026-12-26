# StudyFlow

StudyFlow — учебный трекер дедлайнов. В прототипе можно вести дисциплины и задания, менять статусы, применять фильтры и смотреть сводку по срокам.

Стек: Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic v2, SQLite, React 18, TypeScript и Vite.

## Запуск на Windows

Бэкенд, команды из корня проекта:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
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

## Лабораторные работы

- [ЛР №5 — настройка агентной среды и каркас проекта](docs/lab5.md).
- [ЛР №6 — требования и прототип](docs/lab6.md) — части 1–5.
- [Журнал промптов](docs/prompts.md).
