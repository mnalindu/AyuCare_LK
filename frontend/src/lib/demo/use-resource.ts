'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DEMO_CHANGE } from './store';

/** Stable loader required. Storage and local mutations refresh subscribers. */
export function useDemoResource<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const alive = useRef(false); const running = useRef(false); const queued = useRef(false);
  const loaderRef = useRef(loader); loaderRef.current = loader;
  const generation = useRef(0);
  const reload = useCallback(async () => {
    if (running.current) { queued.current = true; return; }
    running.current = true;
    const version = generation.current;
    try {
      const result = await loaderRef.current();
      if (alive.current && version === generation.current) { setData(result); setError(null); setUpdatedAt(new Date()); }
    } catch (err) { if (alive.current && version === generation.current) setError(err instanceof Error ? err.message : 'Unable to load demo data.'); }
    finally {
      running.current = false;
      if (alive.current && version === generation.current) setLoading(false);
      if (queued.current && alive.current) { queued.current = false; void reload(); }
    }
  }, []);
  useEffect(() => {
    generation.current += 1; alive.current = true; setLoading(true); void reload();
    const listener = () => { void reload(); };
    window.addEventListener(DEMO_CHANGE, listener); window.addEventListener('storage', listener);
    return () => { generation.current += 1; alive.current = false; window.removeEventListener(DEMO_CHANGE, listener); window.removeEventListener('storage', listener); };
  }, [loader, reload]);
  return { data, loading, error, reload, updatedAt };
}
