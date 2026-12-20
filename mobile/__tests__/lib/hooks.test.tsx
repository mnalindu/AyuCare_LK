import { renderHook } from '@testing-library/react-native';

jest.mock('expo-router', () => ({ useIsFocused: jest.fn(() => true) }));

import { useIsFocused } from 'expo-router';

import { usePollingInterval } from '@/lib/hooks';

describe('usePollingInterval', () => {
  it('pauses polling when the screen loses focus', async () => {
    const { result, rerender } = await renderHook(() => usePollingInterval(10_000));
    expect(result.current).toBe(10_000);
    jest.mocked(useIsFocused).mockReturnValue(false);
    await rerender({});
    expect(result.current).toBe(false);
  });
});
