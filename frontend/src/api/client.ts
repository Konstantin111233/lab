import type { Course, CourseInput, CoursePatch, Filters, Page, Summary, Task, TaskInput, TaskPatch } from "./study";
import { pageSize } from "./study";
import type { components } from "./types";

export const apiBaseUrl = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code: string, readonly field?: string) {
    super(message);
  }
}

async function request(path: string, options: RequestInit = {}) {
  const timeout = AbortSignal.timeout(10_000);
  try {
    const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
    const response = await fetch(`${apiBaseUrl}/api${path}`, { ...options, signal });
    if (response.status === 204) return { response, body: undefined };
    let body: unknown;
    if (response.headers.get("content-type")?.includes("application/json")) {
      body = await response.json();
    }
    if (!response.ok) {
      if (response.status >= 500 && body === undefined) {
        throw new ApiError("Нет связи с сервером. Проверьте подключение и повторите запрос.", 0, "network");
      }
      const problem = body as Partial<components["schemas"]["Error"]> | undefined;
      const field = response.status === 422 ? problem?.detail?.match(/\(([a-z_]+)\)$/)?.[1] : undefined;
      throw new ApiError(problem?.detail ?? (response.status === 404 ? "Запись не найдена." : "Не удалось выполнить запрос."), response.status, problem?.code ?? "unknown", field);
    }
    return { response, body };
  } catch (error) {
    if (options.signal?.aborted || error instanceof ApiError) throw error;
    if (timeout.aborted) throw new ApiError("Сервер не ответил за 10 секунд. Повторите запрос.", 0, "timeout");
    throw new ApiError("Нет связи с сервером. Проверьте подключение и повторите запрос.", 0, "network");
  }
}

async function getPage<T>(path: string, signal?: AbortSignal): Promise<Page<T>> {
  const { response, body } = await request(path, { signal });
  return { items: body as T[], total: Number(response.headers.get("X-Total-Count")) };
}

export function getTasks(filters: Filters, offset: number, signal?: AbortSignal) {
  const query = new URLSearchParams({ limit: String(pageSize), offset: String(offset) });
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
  const { body } = await request(`/summary?${new URLSearchParams({ timezone })}`, { signal });
  return body as Summary;
}

async function save(path: string, body: object, id?: number) {
  return request(id === undefined ? path : `${path}/${id}`, {
    method: id === undefined ? "POST" : "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export const createCourse = async (body: CourseInput) => (await save("/courses", body)).body as Course;
export const updateCourse = async (id: number, body: CoursePatch) => (await save("/courses", body, id)).body as Course;
export const createTask = async (body: TaskInput) => (await save("/tasks", body)).body as Task;
export const updateTask = async (id: number, body: TaskPatch) => (await save("/tasks", body, id)).body as Task;
export const deleteCourse = (id: number) => request(`/courses/${id}`, { method: "DELETE" });
export const deleteTask = (id: number) => request(`/tasks/${id}`, { method: "DELETE" });
