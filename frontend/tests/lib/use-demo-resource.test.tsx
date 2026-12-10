import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useDemoResource } from '@/lib/demo/use-resource';
import { DEMO_CHANGE } from '@/lib/demo/store';
describe('Demo resource concurrency', () => {
  it('ignores stale loader responses and loads the latest selection', async () => {
    let finish!: (value: string) => void;
    const first = vi.fn(() => new Promise<string>(resolve => { finish = resolve; }));
    const latest = vi.fn(async () => 'latest selection');
    const view = renderHook(({ loader }) => useDemoResource(loader), { initialProps: { loader: first as () => Promise<string> } });
    view.rerender({ loader: latest });
    await act(async () => { finish('stale selection'); });
    await waitFor(() => expect(view.result.current.data).toBe('latest selection'));
    expect(latest).toHaveBeenCalledTimes(1); view.unmount();
  });
  it('coalesces mutation events without overlapping requests and cleans up listeners', async () => {
    let finish!: (value: string) => void;
    const loader = vi.fn(() => new Promise<string>(resolve => { finish = resolve; }));
    const view = renderHook(() => useDemoResource(loader));
    await act(async () => { window.dispatchEvent(new Event(DEMO_CHANGE)); window.dispatchEvent(new Event(DEMO_CHANGE)); });
    expect(loader).toHaveBeenCalledTimes(1);
    await act(async () => { finish('first'); }); expect(loader).toHaveBeenCalledTimes(2);
    view.unmount(); await act(async () => { finish('second'); window.dispatchEvent(new Event(DEMO_CHANGE)); });
    expect(loader).toHaveBeenCalledTimes(2);
  });
});
