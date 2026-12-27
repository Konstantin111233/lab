# CI StudyFlow

[Workflow](../.github/workflows/ci.yml) запускается при push в `main`, в pull request и вручную после публикации. Задание `check` запускает Ruff, pytest, отдельный прогон контракта, валидацию OpenAPI, ESLint, TypeScript, Vitest и сборку Vite. В артефакты входят `openapi-spec` и `frontend-build`. Задание `containers` собирает оба образа, ждёт готовности Compose и проверяет API smoke-тестом и через nginx. При сбое пишет диагностику, затем удаляет временные контейнеры и том раннера.

## Локальный запуск

В корне проекта, с Python 3.12 и Node 24.16.0 (в Windows использовать Git Bash):

```bash
python -m pip install -r requirements-dev.txt
npm --prefix frontend ci
bash scripts/check.sh
```

Команду установки Python запускайте в активной `.venv`; скрипт умеет сам найти её интерпретатор. Сценарий контейнеров такой же, как в workflow: `docker compose up -d --build --wait`, `bash scripts/smoke.sh http://127.0.0.1:8000` и `curl -fsS http://127.0.0.1:8080/api/health/ready`. Используйте только тестовый экземпляр с отдельной базой и заданным тестовым `SECRET_KEY`. Обычный `docker compose down` сохраняет том.

Если проверка падает, смотрите первый упавший шаг, повторите его на версиях из workflow и сверьте lock-файлы. Если недоступны реестры в Docker, используйте [локальный кэш](lab8.md#сборка-с-локальным-кэшем-при-недоступном-dns-docker). Если недоступен GitHub Actions, до публикации запустите тот же скрипт и контейнерный smoke локально. Новый обязательный тест добавляйте в `scripts/check.sh`, чтобы он выполнялся и на рабочей машине, и на раннере.

На момент сдачи локальные команды проверены; результаты GitHub Actions появятся после публикации ветки и запуска workflow.
