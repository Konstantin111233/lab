# Матрица трассируемости StudyFlow

Пути и тесты ниже — план реализации. Статус «контракт» означает, что поведение описано, но маршрут и тест ещё не написаны. Текущий smoke-тест `/api/health` не покрывает эти FR.

| FR | Сценарий | Где реализуется: операция OpenAPI → интерфейс | Планируемый тест (`backend/tests/test_contract.py`) | Статус |
|---|---|---|---|---|
| FR-001 | S1 | `listCourses`, `createCourse` → дисциплины и форма | `test_create_and_list_course`, `test_duplicate_course_name` | Контракт |
| FR-002 | S4 | `updateCourse`, `deleteCourse` → редактирование и удаление дисциплины | `test_update_course`, `test_delete_course_with_tasks` | Контракт |
| FR-003 | S1 | `createTask` → форма задания | `test_create_task_defaults`, `test_create_task_requires_deadline` | Контракт |
| FR-004 | S3, S4 | `updateTask`, `deleteTask` → форма, смена статуса, диалог | `test_update_and_reopen_task`, `test_delete_task` | Контракт |
| FR-005 | S2 | `listTasks` (`course_id`) → фильтр дисциплины | `test_filter_tasks_by_course` | Контракт |
| FR-006 | S2 | `listTasks` (`status`, `priority`) → фильтры статуса и приоритета | `test_combined_task_filters` | Контракт |
| FR-007 | S2 | `listTasks` (`limit`, `offset`) → таблица и страницы | `test_task_order_and_pagination`, `test_limit_above_maximum` | Контракт |
| FR-008 | S3 | `getSummary`, `updateTask` → сводка | `test_summary_windows_and_completion`, `test_empty_summary` | Контракт |
| FR-009 | S3 | `getSummary` (`busiest_day`) → дополнительный блок сводки | `test_busiest_day_tie_and_empty_window` | Контракт (Should) |

Пока без реализации и выполненных тестов: FR-001…FR-009. Отдельно проверим NFR: замер отклика на 500 заданиях, сохранение после перезапуска, ширину 360/1280 px и клавиатурное управление. Поведение форм при ошибках проверим на фронтенде и вручную.
