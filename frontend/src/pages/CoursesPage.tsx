import { useState } from "react";
import { lastPageOffset, pageSize, type Course } from "../api/study";
import { CourseLabel, EmptyState, ErrorState, LoadingState, Pagination, PartialState } from "../components/States";

export function CoursesPage({ data, loading, error, retry, edit, remove }: {
  data?: Course[]; loading: boolean; error: string; retry: () => void;
  edit: (course?: Course) => void; remove: (course: Course) => void;
}) {
  const [offset, setOffset] = useState(0);
  const total = data?.length ?? 0;
  const pageOffset = Math.min(offset, lastPageOffset(total));
  return <section className="panel" aria-labelledby="courses-title">
    <div className="panel-head"><h2 id="courses-title">Дисциплины</h2><button className="primary" onClick={() => edit()}>Добавить дисциплину</button></div>
    {loading && (data ? <PartialState /> : <LoadingState />)}
    {error && <ErrorState text={error} retry={retry} />}
    {!loading && !error && !total && <EmptyState text="Дисциплин пока нет." action={<button onClick={() => edit()}>Добавить первую</button>} />}
    {data && total > 0 && <>
      <ul className="course-list">{data.slice(pageOffset, pageOffset + pageSize).map((course) => <li key={course.id}>
        <CourseLabel name={course.name} color={course.color} />
        <div className="actions"><button onClick={() => edit(course)}>Изменить</button><button className="danger" onClick={() => remove(course)}>Удалить</button></div>
      </li>)}</ul>
      <Pagination offset={pageOffset} total={total} onChange={setOffset} />
    </>}
  </section>;
}
