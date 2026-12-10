'use client';
import { useEffect, useState } from 'react';
/** A new timeout is scheduled only after the previous refresh settles. */
export function useQueueRefresh(refresh: () => Promise<void>, intervalMs = 10000) {
  const [offline, setOffline] = useState(false); const [refreshing, setRefreshing] = useState(false); const [pollError, setError] = useState<string | null>(null);
  useEffect(() => {
    let stopped = false; let pending = false; let timer: ReturnType<typeof setTimeout> | undefined;
    function schedule() { clearTimeout(timer); if (!stopped) timer = setTimeout(() => { void tick(); }, intervalMs); }
    async function tick() {
      if (stopped || pending) return;
      if (!navigator.onLine) { schedule(); return; }
      pending = true; setRefreshing(true);
      try { await refresh(); if (!stopped) setError(null); }
      catch (err) { if (!stopped) setError(err instanceof Error ? err.message : 'Refresh failed. Please retry.'); }
      finally { pending = false; if (!stopped) { setRefreshing(false); schedule(); } }
    }
    function online() { setOffline(false); clearTimeout(timer); void tick(); }
    function disconnected() { setOffline(true); clearTimeout(timer); schedule(); }
    setOffline(!navigator.onLine); schedule();
    window.addEventListener('online', online); window.addEventListener('offline', disconnected);
    return () => { stopped = true; clearTimeout(timer); window.removeEventListener('online', online); window.removeEventListener('offline', disconnected); };
  }, [refresh, intervalMs]);
  return { offline, refreshing, pollError };
}
