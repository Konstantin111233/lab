import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ApiError, saveCourse, saveTask } from "../api/client";
import { priorityLabels, statusLabels, type Course, type Priority, type Status, type Task } from "../api/types";
import { LoadingState, PartialState, ValidationState } from "./States";

export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={(event) => { event.preventDefault(); close(); }}>
    <h2 id="dialog-title">{title}</h2>{children}
  </dialog>;
}

function localDateTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

type EditorProps = {
  kind: "course" | "task";
  record?: Course | Task;
  courses: Course[];
  loadingCourses: boolean;
  close: () => void;
  saved: () => void;
};

export function Editor({ kind, record, courses, loadingCourses, close, saved }: EditorProps) {
  const course = record && "name" in record ? record : undefined;
  const task = record && "title" in record ? record : undefined;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const label = kind === "task" ? "задание" : "дисциплину";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? "");
    const name = field("name").trim();
    const color = field("color");
    const courseId = Number(field("course_id"));
    const deadline = field("due_at");
    const due = new Date(deadline);
    const description = field("description").trim();
    const next: Record<string, string> = {};
    const limit = kind === "course" ? 100 : 200;
    if (!name || name.length > limit) next.name = `Введите от 1 до ${limit} символов.`;
    if (kind === "course" && !/^#[0-9a-f]{6}$/i.test(color)) next.color = "Нужен цвет в формате #RRGGBB.";
    if (kind === "task") {
      if (!courseId) next.course_id = "Выберите дисциплину.";
      if (Number.isNaN(due.getTime()) || localDateTime(due.toISOString()) !== deadline) next.due_at = "Введите допустимые местные дату и время.";
      if (description.length > 2000) next.description = "Не более 2000 символов.";
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      if (kind === "course") await saveCourse({ name, color }, course?.id);
      else await saveTask({
        title: name, course_id: courseId, due_at: due.toISOString(),
        priority: field("priority") as Priority, description: description || null,
        ...(task ? { status: field("status") as Status } : {}),
      }, task?.id);
      saved();
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Не удалось сохранить.";
      setErrors({ [reason instanceof ApiError && reason.code === "course_name_conflict" ? "name" : "form"]: message });
    } finally { setBusy(false); }
  }

  return <Modal title={`${record ? "Изменить" : "Добавить"} ${label}`} close={() => { if (!busy) close(); }}>
    <form onSubmit={submit} noValidate>
      <label>Название <input name="name" defaultValue={course?.name ?? task?.title} required autoFocus aria-invalid={Boolean(errors.name)} /><ValidationState text={errors.name} /></label>
      {kind === "course" ? <label>Цветовая метка <input type="color" name="color" defaultValue={course?.color ?? "#2563eb"}/><ValidationState text={errors.color} /></label> : <>
        <label>Дисциплина <select name="course_id" defaultValue={task?.course_id ?? ""} disabled={loadingCourses} required><option value="">Выберите дисциплину</option>{courses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><ValidationState text={errors.course_id} /></label>
        {loadingCourses && <PartialState text="Загружаем дисциплины…" />}
        <label>Дедлайн <input name="due_at" type="datetime-local" defaultValue={localDateTime(task?.due_at)} required /><ValidationState text={errors.due_at} /></label>
        <label>Приоритет <select name="priority" defaultValue={task?.priority ?? "normal"}>{Object.entries(priorityLabels).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>
        {task && <label>Статус <select name="status" defaultValue={task.status}>{Object.entries(statusLabels).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>}
        <label>Описание <textarea name="description" defaultValue={task?.description ?? ""} rows={3} /><ValidationState text={errors.description} /></label>
      </>}
      <ValidationState text={errors.form} />
      {busy && <LoadingState text="Сохраняем…" />}
      <div className="dialog-actions"><button type="button" disabled={busy} onClick={close}>Отмена</button><button className="primary" disabled={busy || (kind === "task" && (loadingCourses || !courses.length))}>Сохранить</button></div>
    </form>
  </Modal>;
}
