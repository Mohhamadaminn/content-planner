import { useCallback, useEffect, useState } from "react";

export type Resource<T> =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: T };

export function mapResource<T, U>(resource: Resource<T>, map: (data: T) => U): Resource<U> {
  return resource.status === "ready" ? { status: "ready", data: map(resource.data) } : resource;
}

/**
 * Loads one resource, independent of the others on the page, so that a failing
 * request only breaks its own section. `load` must be a stable function.
 */
export function useResource<T>(load: () => Promise<T>): [Resource<T>, () => void] {
  const [state, setState] = useState<Resource<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((previous) => (previous.status === "loading" ? previous : { status: "loading" }));
    load().then(
      (data) => {
        if (!cancelled) setState({ status: "ready", data });
      },
      () => {
        if (!cancelled) setState({ status: "error" });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [load, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return [state, retry];
}
