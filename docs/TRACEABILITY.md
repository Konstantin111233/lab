# Матрица трассируемости StudyFlow

Матрица после части 5. Контрактные тесты используют отдельную SQLite-базу на каждый сценарий. Smoke-тест `/api/health` относится к запуску, а не к пользовательским требованиям.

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
| FR-009 | S3 | `getSummary` (`busiest_day`) → дополнительный блок сводки | Запланирован тест равной загрузки и пустого периода | Только контракт (Should) |

В Edge проверены основной сценарий, состояния интерфейса и отсутствие горизонтальной прокрутки страницы при 360 и 1280 px. Отдельные проверки NFR — замер на 500 заданиях, сохранение после перезапуска и полный клавиатурный сценарий — ещё не проведены.
