/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () => require('@react-native-community/netinfo/jest/netinfo-mock.js'));

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (k: string) => store.get(k) ?? null),
    setItemAsync: jest.fn(async (k: string, v: string) => {
      store.set(k, v);
    }),
    deleteItemAsync: jest.fn(async (k: string) => {
      store.delete(k);
    }),
    isAvailableAsync: jest.fn(async () => true),
  };
});

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(async () => undefined),
  impactAsync: jest.fn(async () => undefined),
  selectionAsync: jest.fn(async () => undefined),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
}));

// Reanimated 4: official mock shipped with the package (also covers its react-native-svg helpers).
// Needs the official resolver in package.json "jest.resolver" so worklets load their JS (non-native) builds.
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

/** Native visual modules render as plain Views (children kept) so screens stay testable. */
function mockViewComponent(name: string) {
  const React = require('react') as typeof import('react');
  const { View } = require('react-native') as typeof import('react-native');
  const Component = (props: Record<string, unknown>) => React.createElement(View, props);
  Component.displayName = name;
  return Component;
}

jest.mock('expo-blur', () => ({
  BlurView: mockViewComponent('BlurView'),
  BlurTargetView: mockViewComponent('BlurTargetView'),
}));

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: mockViewComponent('LinearGradient'),
}));

jest.mock('expo-image', () => {
  const Image = Object.assign(mockViewComponent('Image'), {
    prefetch: jest.fn(async () => true),
    clearMemoryCache: jest.fn(async () => true),
    clearDiskCache: jest.fn(async () => true),
  });
  return {
    Image,
    ImageBackground: mockViewComponent('ImageBackground'),
    useImage: jest.fn(() => null),
  };
});

jest.mock('expo-video', () => {
  const createPlayer = () => ({
    play: jest.fn(),
    pause: jest.fn(),
    replace: jest.fn(),
    release: jest.fn(),
    addListener: jest.fn(() => ({ remove: jest.fn() })),
    loop: false,
    muted: true,
    playing: false,
    currentTime: 0,
  });
  return {
    VideoView: mockViewComponent('VideoView'),
    VideoAirPlayButton: mockViewComponent('VideoAirPlayButton'),
    useVideoPlayer: jest.fn((_source: unknown, setup?: (player: ReturnType<typeof createPlayer>) => void) => {
      const player = createPlayer();
      setup?.(player);
      return player;
    }),
    createVideoPlayer: jest.fn(() => createPlayer()),
    isPictureInPictureSupported: jest.fn(() => false),
    clearVideoCacheAsync: jest.fn(async () => undefined),
    setVideoCacheSizeAsync: jest.fn(async () => undefined),
    getCurrentVideoCacheSize: jest.fn(() => 0),
  };
});

jest.mock('expo-system-ui', () => ({
  setBackgroundColorAsync: jest.fn(async () => undefined),
  getBackgroundColorAsync: jest.fn(async () => null),
}));
