import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useQueueRefresh } from '@/features/queue/use-queue-refresh';
describe('Controlled queue refresh', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true); });
  afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });
  it('waits for completion before scheduling again and cleans up on unmount', async () => {
    let finish!: () => void; const refresh = vi.fn(() => new Promise<void>(resolve => { finish = resolve; }));
    const view = renderHook(() => useQueueRefresh(refresh, 1000));
    await act(async () => { vi.advanceTimersByTime(1000); }); expect(refresh).toHaveBeenCalledTimes(1);
    await act(async () => { vi.advanceTimersByTime(9000); window.dispatchEvent(new Event('online')); }); expect(refresh).toHaveBeenCalledTimes(1);
    await act(async () => { finish(); });
    await act(async () => { vi.advanceTimersByTime(1000); }); expect(refresh).toHaveBeenCalledTimes(2);
    view.unmount(); await act(async () => { finish(); vi.advanceTimersByTime(5000); }); expect(refresh).toHaveBeenCalledTimes(2);
  });
  it('pauses offline, refreshes on reconnect and surfaces retryable errors', async () => {
    const state = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const refresh = vi.fn<() => Promise<void>>().mockRejectedValueOnce(new Error('Temporary demo error')).mockResolvedValue(undefined);
    const view = renderHook(() => useQueueRefresh(refresh, 1000));
    await act(async () => { vi.advanceTimersByTime(3000); }); expect(refresh).not.toHaveBeenCalled(); expect(view.result.current.offline).toBe(true);
    await act(async () => { state.mockReturnValue(true); window.dispatchEvent(new Event('online')); }); expect(view.result.current.pollError).toBe('Temporary demo error');
    await act(async () => { vi.advanceTimersByTime(1000); }); expect(view.result.current.pollError).toBeNull(); expect(refresh).toHaveBeenCalledTimes(2);
    view.unmount();
  });
});
