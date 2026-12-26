import type { ReactNode } from "react";
import { pageSize } from "../api/study";
import { Button, Spinner } from "./ui/Controls";

export function LoadingState({ text = "Загрузка…" }: { text?: string }) {
  return <p className="state muted" role="status"><Spinner size="sm" decorative /> {text}</p>;
}

export function PartialState({ text = "Обновляем данные…" }: { text?: string }) {
  return <p className="partial" role="status">{text}</p>;
}

export function EmptyState({ text, action }: { text: string; action?: ReactNode }) {
  return <div className="state empty"><p>{text}</p>{action}</div>;
}

export function ErrorState({ text, retry }: { text: string; retry?: () => void }) {
  return <div className="state error" role="alert"><span>{text}</span>{retry && <Button size="sm" onClick={retry}>Повторить</Button>}</div>;
}

export function ValidationState({ text }: { text?: string }) {
  return text ? <span className="validation" role="alert">{text}</span> : null;
}

export function CourseLabel({ name, color }: { name: string; color?: string }) {
  return <span className="course-label"><i aria-hidden="true" style={{ backgroundColor: color }} />{name}</span>;
}

export function Pagination({ offset, total, onChange }: { offset: number; total: number; onChange: (offset: number) => void }) {
  if (total <= pageSize) return null;
  return <nav className="pagination" aria-label="Страницы">
    <button disabled={offset === 0} onClick={() => onChange(offset - pageSize)}>Назад</button>
    <span>{Math.floor(offset / pageSize) + 1} из {Math.ceil(total / pageSize)}</span>
    <button disabled={offset + pageSize >= total} onClick={() => onChange(offset + pageSize)}>Далее</button>
  </nav>;
}
