# ЛР №7 — проверка бэкенда

| FR | Реализация в `backend/services/study.py` | Проверка |
|---|---|---|
| FR-001 | `courses`, `create_course` (стр. 15–28) | `test_operation_examples`, `test_course_conflicts` |
| FR-002 | `update_course`, `delete_course` (стр. 31–52) | `test_operation_examples`, `test_course_conflicts` |
| FR-003 | `create_task` (стр. 81–89) | `test_create_and_title_boundary`, `test_invalid_titles`, `test_invalid_task_values` |
| FR-004 | `update_task`, `delete_task`, `require_task` (стр. 92–118) | `test_operation_examples`, `test_find_and_delete_missing_task` |
| FR-005…FR-007 | `tasks` (стр. 67–78), сортировка и пагинация в репозитории | `test_filters_order_and_page`, `test_combined_filters_order_and_pages` |
| FR-008, FR-009 | `summary` (стр. 134 и далее) | `test_summary_calendar_and_reopen`, `test_busiest_day_tie_and_empty_window` |

`name_key` — внутренний ключ для уникальности названия дисциплины (FR-001 и FR-002). Посторонних полей не добавляли. В отличие от общего примера методички, задания без `due_at` недопустимы по согласованному PRD: валидация отклоняет попытку их создать. Тестируется порядок заданий с обязательными дедлайнами.

## Находки защитного ревью

| Файл | Категория, серьёзность | Находка и исправление |
|---|---|---|
| `schemas/study.py`, `services/study.py` | Дефект валидации, major | Крайние даты могли вызвать ошибку преобразования часового пояса. Добавили `422` для непредставимых дат и обработку уже сохранённых крайних значений в сводке |
| `schemas/study.py` | Дефект валидации, minor | SQLite иначе считает длину строки с NUL. Символ отклоняется в названии до записи |
| `repository/database.py` | Защитное улучшение, minor | Ошибка SQLAlchemy могла записать значения параметров в серверный журнал. Включено `hide_parameters=True` |
| `tests/test_contract.py` | Пробел тестов, minor | Проверили строковый и булевый ID, крайние даты и точный результат FR-009 |
| `docs/openapi.json` | Замечание к контракту, minor | `busiest_day` сохранено необязательным для совместимости с прототипом; текущий API всегда возвращает объект или `null` |

Запросы к данным используют выражения SQLAlchemy с параметрами; прямой SQL — константная команда `PRAGMA foreign_keys=ON`. В проверенных HTTP-ответах внутренних ошибок и секретов не обнаружено. Контракт читается из фиксированного пути. Полный аудит развёрнутой системы и всех журналов не проводился.
