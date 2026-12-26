import { useCallback, useEffect, useState } from "react";
import { getTasks, saveTask } from "../api/client";
import { emptyFilters, formatDue, priorityLabels, statusLabels, type Course, type Filters, type Status, type Summary, type Task } from "../api/types";
import { useResource } from "../api/useResource";
import { CourseLabel, EmptyState, ErrorState, LoadingState, Pagination, PartialState } from "../components/States";

export function SummaryPanel({ data, error, loading, retry }: {
  data?: Summary; error: string; loading: boolean; retry: () => void;
}) {
  return <section className="panel summary" aria-labelledby="summary-title">
    <h2 id="summary-title">Сводка по дедлайнам</h2>
    {loading && (data ? <PartialState /> : <LoadingState />)}
    {error && <ErrorState text={`Не удалось обновить сводку. ${error}`} retry={retry} />}
    {data && <div className="summary-grid">
      {([["Просрочено", data.overdue], ["Сегодня", data.today], ["Следующие 7 дней", data.next_7_days]] as const).map(([title, tasks]) => <details className="metric" key={title}>
        <summary><span>{title}</span><strong>{tasks.length}</strong></summary>
        {tasks.length ? <ul>{tasks.map((task) => <li key={task.id}>{task.title} · {formatDue(task.due_at)}</li>)}</ul> : <p className="muted">Нет заданий</p>}
      </details>)}
      <div className="metric"><span>Выполнено</span><strong>{data.completion_percent}%</strong></div>
    </div>}
  </section>;
}

function FiltersBar({ courses, filters, setFilter, clear, disabled }: {
  courses: Course[]; filters: Filters; setFilter: <K extends keyof Filters>(name: K, value: Filters[K]) => void;
  clear: () => void; disabled: boolean;
}) {
  return <div className="filters">
    <label>Дисциплина <select value={filters.course_id} disabled={disabled} onChange={(e) => setFilter("course_id", e.target.value)}><option value="">Все дисциплины</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></label>
    <label>Статус <select value={filters.status} onChange={(e) => setFilter("status", e.target.value as Filters["status"])}><option value="">Все статусы</option>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    <label>Приоритет <select value={filters.priority} onChange={(e) => setFilter("priority", e.target.value as Filters["priority"])}><option value="">Любой приоритет</option>{Object.entries(priorityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    <button onClick={clear}>Сбросить</button>
  </div>;
}

function TaskTable({ tasks, courses, pending, status, edit, remove }: {
  tasks: Task[]; courses: Course[]; pending: number | null; status: (task: Task, value: Status) => void;
  edit: (task: Task) => void; remove: (task: Task) => void;
}) {
  const byId = new Map(courses.map((course) => [course.id, course]));
  return <div className="table-wrap"><table><thead><tr>{["Задание", "Дисциплина", "Дедлайн", "Приоритет", "Статус", "Действия"].map((item) => <th key={item} scope="col">{item}</th>)}</tr></thead>
    <tbody>{tasks.map((task) => <tr key={task.id}>
      <td data-label="Задание"><strong>{task.title}</strong>{task.description && <span className="task-description">{task.description}</span>}</td>
      <td data-label="Дисциплина"><CourseLabel name={byId.get(task.course_id)?.name ?? `Дисциплина №${task.course_id}`} color={byId.get(task.course_id)?.color} /></td>
      <td data-label="Дедлайн"><time dateTime={task.due_at}>{formatDue(task.due_at)}</time></td>
      <td data-label="Приоритет"><span className={`tag ${task.priority}`}>{priorityLabels[task.priority]}</span></td>
      <td data-label="Статус"><select aria-label={`Статус: ${task.title}`} value={task.status} disabled={pending !== null} onChange={(e) => status(task, e.target.value as Status)}>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></td>
      <td data-label="Действия"><div className="actions"><button onClick={() => edit(task)}>Изменить</button><button className="danger" onClick={() => remove(task)}>Удалить</button></div></td>
    </tr>)}</tbody>
  </table></div>;
}

export function TasksPage({ courses, loadingCourses, courseError, retryCourses, version, refresh, goCourses, edit, remove }: {
  courses: Course[]; loadingCourses: boolean; courseError: string; retryCourses: () => void;
  version: number; refresh: () => void; goCourses: () => void;
  edit: (task?: Task) => void; remove: (task: Task) => void;
}) {
  const [filters, setFilters] = useState(emptyFilters);
  const [offset, setOffset] = useState(0);
  const [pending, setPending] = useState<number | null>(null);
  const [mutationError, setMutationError] = useState("");
  const load = useCallback((signal: AbortSignal) => getTasks(filters, offset, signal), [filters, offset]);
  const { data, loading, error, retry } = useResource(load, version);
  const filtered = Object.values(filters).some(Boolean);
  const clear = () => { setFilters(emptyFilters); setOffset(0); };

  useEffect(() => {
    if (!loading && !error && data && offset > 0 && !data.items.length)
      setOffset(Math.max(0, Math.ceil(data.total / 20) - 1) * 20);
  }, [loading, error, data, offset]);

  async function changeStatus(task: Task, status: Status) {
    setPending(task.id);
    setMutationError("");
    try { await saveTask({ status }, task.id); refresh(); }
    catch (reason) { setMutationError(reason instanceof Error ? reason.message : "Не удалось изменить статус."); }
    finally { setPending(null); }
  }

  return <section className="panel" aria-labelledby="tasks-title">
    <div className="panel-head"><div><h2 id="tasks-title">Задания</h2><p className="muted">Сначала ближайшие дедлайны</p></div><button className="primary" onClick={() => courses.length ? edit() : goCourses()}>Добавить задание</button></div>
    <FiltersBar courses={courses} filters={filters} setFilter={(name, value) => { setFilters((old) => ({ ...old, [name]: value })); setOffset(0); }} clear={clear} disabled={loadingCourses || Boolean(courseError)} />
    {courseError && <ErrorState text={`Дисциплины недоступны. ${courseError}`} retry={retryCourses} />}
    {loading && (data ? <PartialState /> : <LoadingState />)}
    {pending !== null && <PartialState text="Сохраняем статус…" />}
    {error && <ErrorState text={error} retry={retry} />}
    {mutationError && <ErrorState text={mutationError} />}
    {!loading && !error && data?.items.length === 0 && <EmptyState text={filtered ? "Нет заданий по выбранным фильтрам." : "Заданий пока нет."} action={filtered ? <button onClick={clear}>Сбросить фильтры</button> : <button onClick={() => courses.length ? edit() : goCourses()}>{courses.length ? "Добавить первое задание" : "Создать дисциплину"}</button>} />}
    {Boolean(data?.items.length) && data && <TaskTable tasks={data.items} courses={courses} pending={pending} status={changeStatus} edit={edit} remove={remove} />}
    {data && <Pagination offset={offset} total={data.total} onChange={setOffset} />}
  </section>;
}
