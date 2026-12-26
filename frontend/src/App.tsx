import { useState } from "react";
import { deleteCourse, deleteTask, getCourses, getSummary } from "./api/client";
import type { Course, Task } from "./api/study";
import { useResource } from "./api/useResource";
import { Editor } from "./components/Editor";
import { ErrorState, LoadingState } from "./components/States";
import { Button } from "./components/ui/Controls";
import { Modal } from "./components/ui/Surfaces";
import { CoursesPage } from "./pages/CoursesPage";
import { SummaryPanel, TasksPage } from "./pages/TasksPage";
import "./styles.css";

type RecordToEdit = { kind: "course" | "task"; record?: Course | Task };

function ConfirmDelete({ record, close, saved }: { record: Course | Task; close: () => void; saved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    setBusy(true);
    setError("");
    try { await ("name" in record ? deleteCourse(record.id) : deleteTask(record.id)); saved(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Не удалось удалить запись."); }
    finally { setBusy(false); }
  }
  return <Modal open title="Удалить запись?" onClose={close} closeDisabled={busy}>
    <p>«{"name" in record ? record.name : record.title}» будет удалена из трекера.</p>
    {error && <ErrorState text={error} />}
    {busy && <LoadingState text="Удаляем…" />}
    <div className="dialog-actions"><Button disabled={busy} onClick={close}>Отмена</Button><Button variant="danger" loading={busy} onClick={submit}>Удалить</Button></div>
  </Modal>;
}

export default function App() {
  const [page, setPage] = useState<"tasks" | "courses">("tasks");
  const [version, setVersion] = useState(0);
  const [editor, setEditor] = useState<RecordToEdit>();
  const [removing, setRemoving] = useState<Course | Task>();
  const courses = useResource(getCourses, version);
  const summary = useResource(getSummary, version);
  const refresh = () => setVersion((value) => value + 1);
  const saved = () => { setEditor(undefined); setRemoving(undefined); refresh(); };

  return <div className="layout">
    <aside className="site-header">
      <div><p className="eyebrow">Учебный трекер</p><h1>StudyFlow</h1><p className="muted">Дисциплины, задания и дедлайны в одном месте</p></div>
      <nav className="top-nav" aria-label="Разделы">
        <button aria-current={page === "tasks" ? "page" : undefined} onClick={() => setPage("tasks")}>Задания</button>
        <button aria-current={page === "courses" ? "page" : undefined} onClick={() => setPage("courses")}>Дисциплины</button>
      </nav>
    </aside>
    <main className="workspace">
    {page === "tasks" ? <>
      <SummaryPanel {...summary} />
      <TasksPage courses={courses.data ?? []} loadingCourses={courses.loading} courseError={courses.error} retryCourses={courses.retry}
        version={version} refresh={refresh} goCourses={() => setPage("courses")} edit={(record) => setEditor({ kind: "task", record })} remove={setRemoving} />
    </> : <CoursesPage {...courses} edit={(record) => setEditor({ kind: "course", record })} remove={setRemoving} />}
    {editor && <Editor {...editor} courses={courses.data ?? []} loadingCourses={courses.loading} courseError={courses.error} retryCourses={courses.retry} close={() => setEditor(undefined)} saved={saved} />}
    {removing && <ConfirmDelete record={removing} close={() => setRemoving(undefined)} saved={saved} />}
    </main>
  </div>;
}
