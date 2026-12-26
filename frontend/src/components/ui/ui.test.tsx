import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { Button, Input } from "./Controls";
import { Modal } from "./Surfaces";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close ??= function () { this.removeAttribute("open"); };
});
afterEach(cleanup);

it("invokes action but blocks it while disabled or loading", async () => {
  const click = vi.fn();
  const { rerender } = render(<Button onClick={click}>Сохранить</Button>);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button"));
  rerender(<Button onClick={click} disabled>Сохранить</Button>);
  await user.click(screen.getByRole("button"));
  rerender(<Button onClick={click} loading>Сохранить</Button>);
  await user.click(screen.getByRole("button"));
  expect(click).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button").getAttribute("aria-busy")).toBe("true");
});

it("labels an input and links its error and hint", () => {
  const change = vi.fn();
  render(<Input label="Название" value="Анализ" onChange={change} hint="До 200 знаков" error="Ошибка поля" />);
  const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Название" });
  expect(input.value).toBe("Анализ");
  fireEvent.change(input, { target: { value: "Алгебра" } });
  expect(change).toHaveBeenCalledOnce();
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(input.getAttribute("aria-describedby")?.split(" ").map((id) => document.getElementById(id)?.textContent)).toEqual(["До 200 знаков", "Ошибка поля"]);
});

it("traps focus, handles Escape's cancel event and restores focus on close", () => {
  const close = vi.fn();
  const view = (open: boolean) => <><button>Открыть</button><Modal open={open} title="Редактор" onClose={close}><button>Первая</button><button>Последняя</button></Modal></>;
  const { rerender } = render(view(false));
  const trigger = screen.getByRole("button", { name: "Открыть" });
  trigger.focus();
  expect(screen.queryByRole("dialog")).toBeNull();
  rerender(view(true));
  const dialog = screen.getByRole("dialog", { name: "Редактор" });
  const first = screen.getByRole("button", { name: "Первая" });
  const last = screen.getByRole("button", { name: "Последняя" });
  expect(document.activeElement).toBe(first);
  fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
  expect(document.activeElement).toBe(last);
  fireEvent.keyDown(last, { key: "Tab" });
  expect(document.activeElement).toBe(first);
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(close).toHaveBeenCalledOnce();
  rerender(view(false));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(trigger);
});
