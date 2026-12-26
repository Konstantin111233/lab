import type { Course, CourseInput, Filters, Page, Summary, Task, TaskInput } from "./types";

export const apiBaseUrl = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code: string) {
    super(message);
  }
}

async function request(path: string, options: RequestInit = {}) {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}/api${path}`, options);
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError("Нет связи с сервером. Проверьте подключение и повторите запрос.", 0, "network");
  }
  if (!response.ok) {
    const body: { detail?: string; code?: string } | null = await response.json().catch(() => null);
    throw new ApiError(body?.detail ?? "Не удалось выполнить запрос.", response.status, body?.code ?? "unknown");
  }
  return response;
}

async function getPage<T>(path: string, signal?: AbortSignal): Promise<Page<T>> {
  const response = await request(path, { signal });
  return { items: await response.json(), total: Number(response.headers.get("X-Total-Count")) };
}

export function getTasks(filters: Filters, offset: number, signal?: AbortSignal) {
  const query = new URLSearchParams({ limit: "20", offset: String(offset) });
  Object.entries(filters).forEach(([name, value]) => { if (value) query.set(name, value); });
  return getPage<Task>(`/tasks?${query}`, signal);
}

export async function getCourses(signal?: AbortSignal): Promise<Course[]> {
  const courses: Course[] = [];
  do {
    const page = await getPage<Course>(`/courses?limit=100&offset=${courses.length}`, signal);
    courses.push(...page.items);
    if (!page.items.length || courses.length >= page.total) break;
  } while (true);
  return courses;
}

export async function getSummary(signal?: AbortSignal): Promise<Summary> {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const response = await request(`/summary?${new URLSearchParams({ timezone })}`, { signal });
  return response.json();
}

async function save(path: string, body: object, id?: number) {
  await request(id === undefined ? path : `${path}/${id}`, {
    method: id === undefined ? "POST" : "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export const saveCourse = (body: CourseInput, id?: number) => save("/courses", body, id);
export const saveTask = (body: TaskInput, id?: number) => save("/tasks", body, id);
export const deleteCourse = (id: number) => request(`/courses/${id}`, { method: "DELETE" });
export const deleteTask = (id: number) => request(`/tasks/${id}`, { method: "DELETE" });
