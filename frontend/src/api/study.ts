import type { components } from "./types";

type Schemas = components["schemas"];
export type Status = Schemas["Status"];
export type Priority = Schemas["Priority"];
export type Course = Schemas["Course"];
export type Task = Schemas["Task"];
export type Summary = Schemas["Summary"];
export type CourseInput = Schemas["CourseCreate"];
export type CoursePatch = Schemas["CoursePatch"];
export type TaskInput = Schemas["TaskCreate"];
export type TaskPatch = Schemas["TaskPatch"];
export type Filters = { course_id: string; status: Status | ""; priority: Priority | "" };
export type Page<T> = { items: T[]; total: number };

export const pageSize = 20;

export function lastPageOffset(total: number) {
  return Math.max(0, Math.ceil(total / pageSize) - 1) * pageSize;
}

export const statusLabels: Record<Status, string> = {
  not_started: "Не начато", in_progress: "В работе", done: "Выполнено",
};
export const priorityLabels: Record<Priority, string> = {
  low: "Низкий", normal: "Обычный", high: "Высокий",
};
export const emptyFilters: Filters = { course_id: "", status: "", priority: "" };
export const formatDue = (value: string) => new Date(value).toLocaleString("ru-RU", {
  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
});
