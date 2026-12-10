import { BlurTargetView, BlurView } from 'expo-blur';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { createThemedStyles, useTheme } from '@/theme';

/**
 * Wrap the content that should appear blurred behind a GlassSurface on Android
 * (expo-blur needs a `blurTarget` there). Pass its ref to `GlassSurface blurTarget`.
 */
export const GlassBlurTarget = BlurTargetView;

export type GlassSurfaceProps = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Blur strength 1..100. */
  intensity?: number;
  /** Android only: ref of a `GlassBlurTarget` wrapping the content behind. Without it Android uses the solid glass color. */
  blurTarget?: RefObject<ComponentRef<typeof View> | null>;
  /** Force the solid `glass` color (no blur), e.g. on slow devices. */
  solid?: boolean;
  /** Hairline border in `glassBorder` (default true). */
  bordered?: boolean;
  testID?: string;
};

/**
 * Frosted glass panel. iOS and web: native blur with the theme tint.
 * Android: real blur via `dimezisBlurViewSdk31Plus` (Android 12+) when a blur target is given,
 * otherwise the translucent `glass` color.
 */
export function GlassSurface({ children, style, intensity = 40, blurTarget, solid = false, bordered = true, testID }: GlassSurfaceProps) {
  const styles = useStyles();
  const { scheme } = useTheme();
  const canBlur = !solid && (Platform.OS !== 'android' || blurTarget !== undefined);
  const frame = [styles.base, bordered ? styles.border : null, style];

  if (!canBlur) {
    return (
      <View testID={testID} style={[frame, styles.solid]}>
        {children}
      </View>
    );
  }

  return (
    <BlurView
      testID={testID}
      intensity={intensity}
      tint={scheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
      blurMethod="dimezisBlurViewSdk31Plus"
      blurTarget={blurTarget}
      style={frame}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.tint]} />
      {children}
    </BlurView>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  base: { overflow: 'hidden' },
  border: { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.glassBorder },
  solid: { backgroundColor: colors.glass },
  // A lighter tint over the blur keeps text contrast close to the solid fallback.
  tint: { backgroundColor: colors.glass, opacity: 0.5 },
}));
