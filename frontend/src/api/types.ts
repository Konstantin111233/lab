export type Status = "not_started" | "in_progress" | "done";
export type Priority = "low" | "normal" | "high";
export type Course = { id: number; name: string; color: string };
export type Task = {
  id: number;
  course_id: number;
  title: string;
  due_at: string;
  priority: Priority;
  status: Status;
  description: string | null;
};
export type Summary = {
  overdue: Task[];
  today: Task[];
  next_7_days: Task[];
  completion_percent: number;
};
export type CourseInput = Omit<Course, "id">;
export type TaskInput = Partial<Omit<Task, "id">>;
export type Filters = { course_id: string; status: Status | ""; priority: Priority | "" };
export type Page<T> = { items: T[]; total: number };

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
