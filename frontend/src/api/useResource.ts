import { useEffect, useState } from "react";

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>, version: number) {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    load(controller.signal).then(
      (result) => { if (!controller.signal.aborted) setData(result); },
      (reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Ошибка загрузки.");
      },
    ).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [load, version, attempt]);

  return { data, loading, error, retry: () => setAttempt((value) => value + 1) };
}
