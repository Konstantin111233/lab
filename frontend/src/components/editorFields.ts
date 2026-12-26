import { ApiError } from "../api/client";

export function localDateTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export function readFields(data: FormData, kind: "course" | "task") {
  const field = (name: string) => String(data.get(name) ?? "");
  const name = field("name").trim();
  const color = field("color");
  const courseId = Number(field("course_id"));
  const deadline = field("due_at");
  const due = new Date(deadline);
  const description = field("description").trim();
  const errors: Record<string, string> = {};
  const limit = kind === "course" ? 100 : 200;
  if (!name || [...name].length > limit) errors.name = `Введите от 1 до ${limit} символов.`;
  if (kind === "course" && !/^#[0-9a-f]{6}$/i.test(color)) errors.color = "Нужен цвет в формате #RRGGBB.";
  if (kind === "task") {
    if (!courseId) errors.course_id = "Выберите дисциплину.";
    if (Number.isNaN(due.getTime()) || localDateTime(due.toISOString()) !== deadline) errors.due_at = "Введите допустимые местные дату и время.";
    if ([...description].length > 2000) errors.description = "Не более 2000 символов.";
  }
  return { name, color, courseId, due, description, field, errors };
}

export function saveError(reason: unknown, kind: "course" | "task"): Record<string, string> {
  const message = reason instanceof Error ? reason.message : "Не удалось сохранить.";
  let key = "form";
  if (reason instanceof ApiError) {
    if (reason.code === "course_name_conflict") key = "name";
    else if (reason.code === "course_not_found" && kind === "task") key = "course_id";
    else if (reason.field === "title" || reason.field === "name") key = "name";
    else if (reason.field && ["color", "course_id", "due_at", "priority", "status", "description"].includes(reason.field)) key = reason.field;
  }
  return { [key]: message };
}
