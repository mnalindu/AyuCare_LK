import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { createThemedStyles, useTheme } from '@/theme';

import { AppText } from './AppText';

export type AccordionProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Uncontrolled start state. */
  initiallyExpanded?: boolean;
  /** Controlled mode: pass both. */
  expanded?: boolean;
  onToggle?: (expanded: boolean) => void;
  testID?: string;
};

/** Expandable section with a rotating chevron. */
export function Accordion({ title, subtitle, children, initiallyExpanded = false, expanded, onToggle, testID }: AccordionProps) {
  const styles = useStyles();
  const { colors, motion, iconSize } = useTheme();
  const reduce = useReducedMotion();
  const [internal, setInternal] = useState(initiallyExpanded);
  const open = expanded ?? internal;
  const rotation = useSharedValue(open ? 180 : 0);

  useEffect(() => {
    const to = open ? 180 : 0;
    rotation.set(reduce ? to : withTiming(to, { duration: motion.duration.base, easing: motion.easing }));
  }, [open, reduce, rotation, motion.duration.base, motion.easing]);

  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.get()}deg` }] }));

  const toggle = () => {
    const next = !open;
    if (expanded === undefined) setInternal(next);
    onToggle?.(next);
  };

  return (
    <View style={styles.wrap} testID={testID}>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.header, pressed ? styles.pressed : null]}
      >
        <View style={styles.flex}>
          <AppText variant="bodyStrong">{title}</AppText>
          {subtitle ? (
            <AppText variant="caption" color="textMuted">
              {subtitle}
            </AppText>
          ) : null}
        </View>
        <Animated.View style={chevron}>
          <Ionicons name="chevron-down" size={iconSize.md} color={colors.textMuted} />
        </Animated.View>
      </Pressable>
      {open ? (
        <Animated.View entering={reduce ? undefined : FadeIn.duration(motion.duration.fast)} style={styles.body}>
          {children}
        </Animated.View>
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, touch }) => ({
  wrap: { borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.minSize + 8, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  pressed: { backgroundColor: colors.surfaceAlt },
  flex: { flex: 1 },
  body: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.sm },
}));
