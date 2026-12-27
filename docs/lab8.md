# ЛР №8. Развёртывание и сопровождение

**StudyFlow**, ветка `feature/deploy`. Выполнены части 1–3.

## 1. Окружение и конфигурация

- `pydantic-settings` читает переменные окружения и локальный `.env`. По умолчанию режим разработки использует прежний SQLite-файл. Production отклоняет отсутствующий, пустой или демонстрационный `SECRET_KEY`. Запуск Uvicorn без секрета завершился ошибкой с указанием переменной.
- Версии Python-пакетов зафиксированы: `requirements.txt` для запуска, `requirements-dev.txt` для разработки и тестов. Для фронтенда используется `package-lock.json` и `npm ci`; базовые образы зафиксированы по digest.
- Проверен чистый локальный `git clone --no-hardlinks --branch feature/deploy` из коммита `26ae913`: новая `.venv`, установка из `requirements.txt`, копия `.env.example` в `.env`, запуск Uvicorn на порту 8108. Liveness и readiness ответили `200`, `pip check` прошёл, Git остался чистым.

## 2. Health-check и логирование

| Проверка | Фактический результат |
|---|---|
| Liveness | `200` с версией, временем работы и UTC-меткой, без запроса к БД |
| Readiness | `200 → 503 → 200`: временный SQLite-файл переименован и восстановлен; пока файл отсутствовал, liveness продолжал отвечать `200` |
| `X-Request-ID` | Сервер создаёт UUID и сохраняет переданный валидный UUID; значение из ответа найдено в JSON-логе соответствующего запроса |
| Логи | Development — текст, production — JSON. Есть метод, шаблон пути, статус, длительность и UUID. Синтетические имя и email не появились в логе после создания задания; тест исключения также проверяет, что в лог не попали тело, параметры запроса и текст исключения |

В первой проверке логов FastAPI вернул относительный шаблон `/tasks`. Теперь префикс восстанавливается до `/api/tasks`; исходный пользовательский URL не пишется.

## 3. Docker Compose

- Docker Desktop 4.41.2, Engine 28.1.1, Compose 2.35.1. После запуска Desktop Linux Engine стал доступен.
- Оба образа собраны многоэтапно. Бэкенд работает как UID `10001`, nginx — UID `101`. Оба контейнера получили `healthy`. В runtime не попали `.git`, `.venv`, `.env` или `node_modules`; образ API содержит приложение и контракт, nginx — статическую сборку.
- В Edge через nginx созданы тестовая дисциплина и задание, изменён статус. После перезапуска API запись сохранилась. Тестовые записи удалены, рабочая локальная БД не переносилась. После `docker compose down` том остался на месте, затем оба сервиса запущены снова. Интерфейс вернул HTTP 200, readiness через nginx вернул `ok`.
- Обычная сборка зависимостей внутри Docker не прошла из-за DNS. Для проверенной сборки использованы загруженные на хосте Linux-колёса и npm-кэш с теми же версиями. Для npm-кэша потребовалось предварительно создать каталог `/root/.npm` в этапе сборки. Обходной вариант описан ниже.

### Сборка с локальным кэшем при недоступном DNS Docker

Для Linux/amd64 из корня проекта в PowerShell:

```powershell
.\.venv\Scripts\python.exe -m pip download --only-binary=:all: --platform manylinux2014_x86_64 --platform manylinux_2_28_x86_64 --python-version 3.12 --implementation cp --abi cp312 --dest .venv/lr8-wheels -r requirements.txt
npm.cmd --prefix frontend ci --cache .venv/lr8-npm --no-audit --os linux --cpu x64 --libc musl
```

Создать `.venv/lr8-offline.yml` с такими контекстами и выполнить `docker compose -f docker-compose.yml -f .venv/lr8-offline.yml up -d --build --wait` с заданным `SECRET_KEY`:

```yaml
services:
  api:
    build:
      context: .
      additional_contexts:
        dependency-cache: ./.venv/lr8-wheels
  web:
    build:
      context: ./frontend
      additional_contexts:
        dependency-cache: ./.venv/lr8-npm
```

На Windows после наполнения Linux-кэша выполнить обычное `npm.cmd --prefix frontend ci` перед локальными проверками фронтенда.

**Проверки:** 33 pytest (одно предупреждение Starlette), 7 Vitest, Ruff, ESLint, TypeScript, сборка Vite и валидация OpenAPI прошли. Проверенный адрес: <http://127.0.0.1:8080>.
