import { useEffect, useReducer, useRef, useState } from "react";

const cache = new Map<string, unknown>();

/**
 * Loads data and remembers it for the visit. A page opened again (typically with the back button) renders
 * at full height on its first frame, so its scroll position can be restored at once; fresh data follows quietly.
 * `keepPrevious` shows the last result while a new key loads.
 */
export function useCached<T>(key: string, load: () => Promise<T>, keepPrevious = false) {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const last = useRef<T | undefined>(undefined);
  const data = (cache.get(key) as T | undefined) ?? (keepPrevious ? last.current : undefined);
  useEffect(() => { last.current = data; });
  useEffect(() => {
    let stale = false;
    setFailedKey(null);
    load().then((fresh) => {
      // Same content keeps the same object, so maps and lists are not rebuilt for nothing.
      if (JSON.stringify(fresh) !== JSON.stringify(cache.get(key))) cache.set(key, fresh);
      if (!stale) refresh();
    }).catch(() => { if (!stale) setFailedKey(key); });
    return () => { stale = true; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return { data, failed: failedKey === key };
}
