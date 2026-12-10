import Ionicons from '@expo/vector-icons/Ionicons';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { createThemedStyles, useTheme } from '@/theme';

import { AnimatedPressable } from './AnimatedPressable';
import { AppText } from './AppText';
import { Badge, type BadgeTone } from './Badge';
import type { IconName } from './Button';

export type FeatureCardProps = {
  icon: IconName;
  title: string;
  body?: string;
  /** Small tag, e.g. "Coming soon". */
  badge?: string;
  badgeTone?: BadgeTone;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Icon tile + title + short text. Pressable when `onPress` is given. */
export function FeatureCard({ icon, title, body, badge, badgeTone = 'neutral', onPress, accessibilityLabel, style, testID }: FeatureCardProps) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const content = (
    <>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={iconSize.lg} color={colors.primary} />
      </View>
      <AppText variant="h3" numberOfLines={2}>
        {title}
      </AppText>
      {body ? (
        <AppText variant="bodySmall" color="textMuted">
          {body}
        </AppText>
      ) : null}
      {badge ? <Badge label={badge} tone={badgeTone} /> : null}
    </>
  );
  if (onPress) {
    return (
      <AnimatedPressable
        testID={testID}
        onPress={onPress}
        accessibilityLabel={accessibilityLabel ?? [title, body, badge].filter(Boolean).join(', ')}
        style={[styles.card, style]}
      >
        {content}
      </AnimatedPressable>
    );
  }
  return (
    <View testID={testID} style={[styles.card, style]} accessible accessibilityLabel={accessibilityLabel ?? [title, body, badge].filter(Boolean).join(', ')}>
      {content}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, elevation }) => ({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
    ...elevation.level1,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
}));
