import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { call, type Result } from "./api.js";

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    useCallback((changed: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", changed);
      return () => { media.removeEventListener("change", changed); };
    }, [query]),
    () => window.matchMedia(query).matches,
  );
}
export const useStill = () => useMedia("(prefers-reduced-motion: reduce)");

/** Loads once, and again on `reload`. */
export function useLoad<T>(path: string): { result: Result<T> | null; reload: () => void; set: (data: T) => void } {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    void call<T>(path).then((next) => { if (live) setResult(next); });
    return () => { live = false; };
  }, [path, turn]);
  return { result, reload: useCallback(() => { setTurn((n) => n + 1); }, []), set: useCallback((data: T) => { setResult({ ok: true, data }); }, []) };
}

/** Asks again until `done` says to stop. */
export function usePoll<T>(path: string, done: (data: T) => boolean, everyMs: number) {
  const { result, reload, set } = useLoad<T>(path);
  const waiting = result === null ? false : result.ok ? !done(result.data) : result.status === 0;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(reload, everyMs);
    return () => { clearTimeout(timer); };
  }, [waiting, result, reload, everyMs]);
  return { result, reload, set };
}
