import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import * as api from "../api/client";
import { emptyFilters, type Task } from "../api/study";
import { Editor } from "../components/Editor";
import { SummaryPanel, TaskFilters, TasksPage } from "./TasksPage";

vi.mock("../api/client", async (load) => ({
  ...(await load<typeof api>()), getTasks: vi.fn(), createTask: vi.fn(),
}));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close ??= function () { this.removeAttribute("open"); };
});
afterEach(() => { cleanup(); vi.resetAllMocks(); });

const course = { id: 1, name: "Математика", color: "#2563EB" };
const task: Task = { id: 1, title: "Сдать отчёт", course_id: 1, due_at: "2027-01-03T12:00:00Z", priority: "high", status: "not_started", description: null };
const idle = () => {};

it("shows loading, failure with retry, the task table and a filtered empty result", async () => {
  let reject!: (reason: Error) => void;
  vi.mocked(api.getTasks).mockReturnValueOnce(new Promise((_, fail) => { reject = fail; }));
  vi.mocked(api.getTasks).mockResolvedValueOnce({ items: [task], total: 1 }).mockResolvedValueOnce({ items: [], total: 0 });
  render(<TasksPage courses={[course]} loadingCourses={false} courseError="" retryCourses={idle} version={0} refresh={idle} goCourses={idle} edit={idle} remove={idle} />);
  expect(screen.getByText("Загрузка…")).toBeTruthy();
  reject(new Error("Нет связи"));
  expect(await screen.findByRole("alert")).toBeTruthy();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Повторить" }));
  expect(within(await screen.findByRole("table")).getByText(task.title)).toBeTruthy();
  await user.selectOptions(screen.getByLabelText("Дисциплина"), "1");
  expect(await screen.findByText("Нет заданий по выбранным фильтрам.")).toBeTruthy();
  expect(api.getTasks).toHaveBeenLastCalledWith({ ...emptyFilters, course_id: "1" }, 0, expect.any(AbortSignal));
});

it("passes the selected status to the filters callback", async () => {
  const setFilter = vi.fn();
  render(<TaskFilters disabled={false} courses={[course]} filters={emptyFilters} setFilter={setFilter} clear={idle} />);
  await userEvent.setup().selectOptions(screen.getByLabelText("Статус"), "done");
  expect(setFilter).toHaveBeenCalledWith("status", "done");
});

it("blocks a blank form and shows a server error on the relevant field without losing input", async () => {
  vi.mocked(api.createTask).mockRejectedValueOnce(new api.ApiError("Срок не принят", 422, "validation_failed", "due_at"));
  render(<Editor kind="task" courses={[course]} loadingCourses={false} courseError="" retryCourses={idle} close={idle} saved={idle} />);
  const user = userEvent.setup();
  const submit = screen.getByRole("button", { name: "Сохранить" });
  await user.click(submit);
  expect(screen.getByText("Введите от 1 до 200 символов.")).toBeTruthy();
  expect(api.createTask).not.toHaveBeenCalled();
  await user.type(screen.getByRole("textbox", { name: "Название" }), "Отчёт");
  await user.selectOptions(screen.getByRole("combobox", { name: "Дисциплина" }), "1");
  const date = screen.getByLabelText<HTMLInputElement>(/^Дедлайн/);
  await user.type(date, "2027-01-03T12:00");
  expect(date.value).toBe("2027-01-03T12:00");
  await user.click(submit);
  expect(await screen.findByText("Срок не принят")).toBeTruthy();
  expect(date.getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Название" }).value).toBe("Отчёт");
});

it("renders deadline counts, completion and busiest day", () => {
  render(<SummaryPanel data={{ overdue: [task, { ...task, id: 2 }], today: [], next_7_days: [task], completion_percent: 67, busiest_day: { date: "2027-01-03", task_count: 1 } }} retry={idle} error="" loading={false} />);
  expect(screen.getByText("Просрочено").parentElement?.textContent).toBe("Просрочено2");
  expect(screen.getByText("Сегодня").parentElement?.textContent).toBe("Сегодня0");
  expect(screen.getByText("67%")).toBeTruthy();
  expect(screen.getByText(/Самый загруженный день/)).toBeTruthy();
});
