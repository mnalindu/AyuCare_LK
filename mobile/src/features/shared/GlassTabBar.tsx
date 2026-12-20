import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { AppText, GlassSurface } from '@/components';
import { createThemedStyles, useTheme } from '@/theme';

type TabItemProps = {
  label: string;
  focused: boolean;
  icon: ReactNode;
  onPress: () => void;
  onLongPress: () => void;
  testID?: string;
  accessibilityLabel: string;
};

function TabItem({ label, focused, icon, onPress, onLongPress, testID, accessibilityLabel }: TabItemProps) {
  const styles = useStyles();
  const { motion } = useTheme();
  const reduce = useReducedMotion();
  const active = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    const to = focused ? 1 : 0;
    active.set(reduce ? to : withSpring(to, motion.spring));
  }, [focused, reduce, active, motion.spring]);

  const pill = useAnimatedStyle(() => ({
    opacity: active.get(),
    transform: [{ scaleX: 0.5 + 0.5 * active.get() }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={styles.item}
    >
      <View style={styles.iconWrap}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.pill, pill]} />
        {icon}
      </View>
      <AppText variant="small" color={focused ? 'primary' : 'textMuted'} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** Frosted tab bar: animated pill behind the active icon, labels always visible, haptic on change. */
export function GlassTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const styles = useStyles();
  const { colors, spacing, iconSize } = useTheme();

  return (
    <GlassSurface bordered={false} style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.xs) }]} testID="glass-tab-bar">
      <View style={styles.row} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const descriptor = descriptors[route.key];
          if (!descriptor) return null;
          const { options } = descriptor;
          const focused = index === state.index;
          const label = typeof options.tabBarLabel === 'string' ? options.tabBarLabel : (options.title ?? route.name);
          const color = focused ? colors.primary : colors.textMuted;

          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              Haptics.selectionAsync().catch(() => undefined);
              navigateToTab(route.key);
            }
          };
          const onLongPress = () => {
            emitter.emit({ type: 'tabLongPress', target: route.key });
          };

          return (
            <TabItem
              key={route.key}
              label={label}
              focused={focused}
              icon={options.tabBarIcon?.({ focused, color, size: iconSize.lg }) ?? null}
              onPress={onPress}
              onLongPress={onLongPress}
              testID={options.tabBarButtonTestID ?? `tab-${route.name}`}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            />
          );
        })}
      </View>
    </GlassSurface>
  );
}

const useStyles = createThemedStyles(({ colors, spacing, radius, touch }) => ({
  bar: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.glassBorder },
  row: { flexDirection: 'row', paddingTop: spacing.xs, paddingHorizontal: spacing.xs },
  // Width follows the name, so five names fit: a long one gets more room than a short one.
  item: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minHeight: touch.minSize + spacing.md, alignItems: 'center', justifyContent: 'center', gap: spacing.xxs },
  iconWrap: { width: touch.minSize, height: spacing.xxl, alignItems: 'center', justifyContent: 'center' },
  pill: { borderRadius: radius.pill, backgroundColor: colors.primarySoft },
}));
