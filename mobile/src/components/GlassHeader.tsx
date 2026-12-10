import type { ComponentRef, ReactNode, RefObject } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createThemedStyles } from '@/theme';

import { AppText } from './AppText';
import { GlassSurface } from './GlassSurface';

export type GlassHeaderProps = {
  /** Left slot (logo, back button). */
  left?: ReactNode;
  /** Plain title when no custom left slot content is needed. */
  title?: string;
  /** Right slot (icon buttons, avatar). */
  right?: ReactNode;
  /** Optional second row (e.g. a SearchField). */
  children?: ReactNode;
  /**
   * 0 = transparent (over a hero), 1 = frosted glass. Drive it from a scroll shared value
   * on the UI thread. When omitted the header is always glass.
   */
  progress?: SharedValue<number>;
  /** Overlay the content (position absolute at the top). */
  floating?: boolean;
  /** Android blur target, see GlassSurface. */
  blurTarget?: RefObject<ComponentRef<typeof View> | null>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Safe-area aware top bar on a glass surface. */
export function GlassHeader({ left, title, right, children, progress, floating = false, blurTarget, style, testID }: GlassHeaderProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const glassStyle = useAnimatedStyle(() => ({ opacity: progress ? Math.min(1, Math.max(0, progress.get())) : 1 }));

  return (
    <View testID={testID} style={[floating ? styles.floating : null, { paddingTop: insets.top }, style]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, glassStyle]}>
        <GlassSurface blurTarget={blurTarget} bordered={false} style={[StyleSheet.absoluteFill, styles.edge]} />
      </Animated.View>
      <View style={styles.row}>
        <View style={styles.left}>
          {left}
          {title ? (
            <AppText variant="h3" accessibilityRole="header" numberOfLines={1} style={styles.title}>
              {title}
            </AppText>
          ) : null}
        </View>
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
      {children ? <View style={styles.extra}>{children}</View> : null}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, spacing }) => ({
  floating: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  edge: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.glassBorder },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: spacing.screen, gap: spacing.sm },
  left: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flexShrink: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  extra: { paddingHorizontal: spacing.screen, paddingBottom: spacing.sm },
}));
