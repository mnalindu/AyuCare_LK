import { z } from 'zod';

export const DEMO_CHANGE = 'ayucare:demo-change';
export function createDemoStore<T>(key: string, schema: z.ZodType<T>, seed: () => T) {
  function read(): T {
    if (typeof window === 'undefined') throw new Error('Demo services are available in the browser only.');
    let raw: string | null;
    try { raw = window.localStorage.getItem(key); } catch { throw new Error('Browser storage is unavailable. Enable local storage and retry.'); }
    if (raw === null) { const initial = seed(); write(initial); return initial; }
    try { return schema.parse(JSON.parse(raw)); } catch { throw new Error(`Saved demo data (${key}) is invalid. Clear this demo storage key in browser settings to restart.`); }
  }
  function write(value: T) {
    const checked = schema.parse(value);
    try { window.localStorage.setItem(key, JSON.stringify(checked)); } catch { throw new Error('Could not save demo changes. Browser storage may be full or disabled.'); }
    window.dispatchEvent(new Event(DEMO_CHANGE));
  }
  function update<R>(change: (value: T) => { value: T; result: R }): R {
    const { value, result } = change(read());
    write(value);
    return result;
  }
  return { key, read, write, update };
}
