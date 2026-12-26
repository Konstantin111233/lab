# Матрица трассируемости StudyFlow

Матрица после ЛР №7. Контрактные тесты используют отдельную SQLite-базу на каждый сценарий. Smoke-тест `/api/health` относится к запуску, а не к пользовательским требованиям.

| FR | Сценарий | Где реализуется: операция OpenAPI → интерфейс | Тест (`backend/tests/test_contract.py`) | Статус |
|---|---|---|---|---|
| FR-001 | S1 | `listCourses`, `createCourse` → дисциплины и форма | `test_operation_examples`, `test_course_conflicts` | Прототип проверен |
| FR-002 | S4 | `updateCourse`, `deleteCourse` → редактирование и удаление дисциплины | `test_operation_examples`, `test_course_conflicts` | Прототип проверен |
| FR-003 | S1 | `createTask` → форма задания | `test_operation_examples`, `test_error_contract` | Прототип проверен |
| FR-004 | S3, S4 | `updateTask`, `deleteTask` → форма, смена статуса, диалог | `test_operation_examples`, `test_summary_calendar_and_reopen` | Прототип проверен |
| FR-005 | S2 | `listTasks` (`course_id`) → фильтр дисциплины | `test_combined_filters_order_and_pages` | Прототип проверен |
| FR-006 | S2 | `listTasks` (`status`, `priority`) → фильтры статуса и приоритета | `test_combined_filters_order_and_pages` | Прототип проверен |
| FR-007 | S2 | `listTasks` (`limit`, `offset`) → таблица и страницы | `test_combined_filters_order_and_pages`, `test_error_contract` | Прототип проверен |
| FR-008 | S3 | `getSummary`, `updateTask` → сводка | `test_summary_calendar_and_reopen` | Прототип проверен |
| FR-009 | S3 | `getSummary` (`busiest_day`) → дополнительный блок сводки | `test_summary_calendar_and_reopen`; `test_busiest_day_tie_and_empty_window` в `backend/tests/test_service.py` | Реализован и проверен |

Все FR-001…FR-009 реализованы и покрыты проверками, в том числе по [карте сервисов](reviews/lr7-backend.md). В Edge повторены [семь сценариев](reviews/lr7-manual.md); проверены отсутствие горизонтальной прокрутки при 360/1280 px, сохранение записей после перезапуска API и клавиатурное управление диалогом. Максимумы пяти замеров на 500 заданиях: 121 мс для фильтрации и 719 мс для сводки — ниже порога 1000 мс (NFR-01).
