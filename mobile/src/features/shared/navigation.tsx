import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useMemo, type ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { fontFamily, useTheme, type ThemeColors } from '@/theme';

import { GlassTabBar } from './GlassTabBar';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Shared tab bar look for both apps. */
export function tabScreenOptions(colors: ThemeColors) {
  return {
    headerShown: false,
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.textMuted,
    tabBarLabelStyle: { fontFamily: fontFamily.bodyMedium, fontSize: 12 },
    tabBarAllowFontScaling: false,
    sceneStyle: { backgroundColor: colors.background },
  } as const;
}

/** Glass tab bar for both apps (pass to `<Tabs tabBar={renderTabBar}>`). */
export function renderTabBar(props: BottomTabBarProps) {
  return <GlassTabBar {...props} />;
}

export function useTabScreenOptions() {
  const { colors } = useTheme();
  return useMemo(() => tabScreenOptions(colors), [colors]);
}

export function tabIcon(active: IconName, inactive: IconName) {
  return function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    const { colors } = useTheme();
    return <Ionicons name={focused ? active : inactive} color={typeof color === 'string' ? color : colors.textMuted} size={Math.min(size, 24)} />;
  };
}

/** Stack header look for pushed screens. */
export function stackScreenOptions(colors: ThemeColors) {
  return {
    headerShown: true,
    headerTintColor: colors.primary,
    headerTitleStyle: { fontFamily: fontFamily.headingSemi, color: colors.textStrong },
    headerStyle: { backgroundColor: colors.surface },
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal',
    contentStyle: { backgroundColor: colors.background },
    animation: 'slide_from_right',
  } as const;
}

export function useStackScreenOptions() {
  const { colors } = useTheme();
  return useMemo(() => stackScreenOptions(colors), [colors]);
}
