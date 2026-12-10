import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';

import { AnimatedSplash, AyuCareLogo, hasSplashPlayed, markSplashPlayed, resetSplashPlayed } from '@/components/brand';
import { motion } from '@/theme';

import { renderWithProviders } from '../render';

describe('AyuCareLogo', () => {
  it('renders the full variant with the wordmark', async () => {
    await renderWithProviders(<AyuCareLogo testID="logo" variant="full" />);
    expect(screen.getByTestId('logo')).toBeTruthy();
    expect(screen.getByLabelText('AyuCare logo')).toBeTruthy();
    expect(screen.getByText('Ayu')).toBeTruthy();
    expect(screen.getByText('Care')).toBeTruthy();
  });

  it('renders the mark variant without the wordmark, in dark mode and animated', async () => {
    await renderWithProviders(<AyuCareLogo testID="logo" variant="mark" animated size={64} />, undefined, 'dark');
    expect(screen.getByTestId('logo')).toBeTruthy();
    expect(screen.queryByText('Ayu')).toBeNull();
  });
});

describe('AnimatedSplash', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    resetSplashPlayed();
  });

  it('calls onFirstFrame on layout and onFinish once after the full timeline', async () => {
    const onFinish = jest.fn();
    const onFirstFrame = jest.fn();
    await renderWithProviders(<AnimatedSplash onFinish={onFinish} onFirstFrame={onFirstFrame} />);
    expect(screen.getByText('Care, on your time')).toBeTruthy();

    const layer = screen.getByTestId('animated-splash');
    await fireEvent(layer, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 640 } } });
    await fireEvent(layer, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 640 } } });
    expect(onFirstFrame).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(motion.splash.total - 1);
    });
    expect(onFinish).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(motion.splash.total * 3);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('finishes after a 400 ms fade when reduce motion is on', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    const onFinish = jest.fn();
    await renderWithProviders(<AnimatedSplash onFinish={onFinish} />);
    await act(async () => {
      jest.advanceTimersByTime(motion.splash.reduced);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
    await act(async () => {
      jest.advanceTimersByTime(motion.splash.total * 2);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('does not call onFinish after unmount', async () => {
    const onFinish = jest.fn();
    const { unmount } = await renderWithProviders(<AnimatedSplash onFinish={onFinish} />);
    await unmount();
    await act(async () => {
      jest.advanceTimersByTime(motion.splash.total * 2);
    });
    expect(onFinish).not.toHaveBeenCalled();
  });

  it('remembers that it played this launch', () => {
    expect(hasSplashPlayed()).toBe(false);
    markSplashPlayed();
    expect(hasSplashPlayed()).toBe(true);
  });
});
