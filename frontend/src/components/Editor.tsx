import { useState, type FormEvent } from "react";
import { createCourse, createTask, updateCourse, updateTask } from "../api/client";
import { priorityLabels, statusLabels, type Course, type Priority, type Status, type Task } from "../api/study";
import { ErrorState, LoadingState, PartialState, ValidationState } from "./States";
import { Button, Input, Select } from "./ui/Controls";
import { Modal } from "./ui/Surfaces";
import { localDateTime, readFields, saveError } from "./editorFields";

type EditorProps = {
  kind: "course" | "task";
  record?: Course | Task;
  courses: Course[];
  loadingCourses: boolean;
  courseError: string;
  retryCourses: () => void;
  close: () => void;
  saved: () => void;
};

export function Editor({ kind, record, courses, loadingCourses, courseError, retryCourses, close, saved }: EditorProps) {
  const course = record && "name" in record ? record : undefined;
  const task = record && "title" in record ? record : undefined;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const label = kind === "task" ? "задание" : "дисциплину";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { name, color, courseId, due, description, field, errors: next } = readFields(new FormData(event.currentTarget), kind);
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      if (kind === "course") {
        if (course) await updateCourse(course.id, { name, color });
        else await createCourse({ name, color });
      } else {
        const values = { title: name, course_id: courseId, due_at: due.toISOString(), priority: field("priority") as Priority, description: description || null };
        if (task) await updateTask(task.id, { ...values, status: field("status") as Status });
        else await createTask(values);
      }
      saved();
    } catch (reason) {
      setErrors(saveError(reason, kind));
    } finally { setBusy(false); }
  }

  return <Modal open title={`${record ? "Изменить" : "Добавить"} ${label}`} onClose={close} closeDisabled={busy}>
    <form onSubmit={submit} noValidate>
      <Input label="Название" name="name" defaultValue={course?.name ?? task?.title} required error={errors.name} />
      {kind === "course" ? <Input label="Цветовая метка" type="color" name="color" defaultValue={course?.color ?? "#2563eb"} error={errors.color} /> : <>
        <Select label="Дисциплина" name="course_id" defaultValue={String(task?.course_id ?? "")} disabled={loadingCourses} required error={errors.course_id} options={[{ value: "", label: "Выберите дисциплину" }, ...courses.map((item) => ({ value: String(item.id), label: item.name }))]} />
        {loadingCourses && <PartialState text="Загружаем дисциплины…" />}
        {courseError && <ErrorState text={courseError} retry={retryCourses} />}
        <Input label="Дедлайн" name="due_at" type="datetime-local" defaultValue={localDateTime(task?.due_at)} required error={errors.due_at} />
        <Select label="Приоритет" name="priority" defaultValue={task?.priority ?? "normal"} error={errors.priority} options={Object.entries(priorityLabels).map(([value, label]) => ({ value, label }))} />
        {task && <Select label="Статус" name="status" defaultValue={task.status} error={errors.status} options={Object.entries(statusLabels).map(([value, label]) => ({ value, label }))} />}
        <label>Описание <textarea name="description" defaultValue={task?.description ?? ""} rows={3} aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? "description-error" : undefined} />{errors.description && <span id="description-error"><ValidationState text={errors.description} /></span>}</label>
      </>}
      <ValidationState text={errors.form} />
      {busy && <LoadingState text="Сохраняем…" />}
      <div className="dialog-actions"><Button disabled={busy} onClick={close}>Отмена</Button><Button type="submit" variant="primary" loading={busy} disabled={kind === "task" && (loadingCourses || !courses.length)}>Сохранить</Button></div>
    </form>
  </Modal>;
}
