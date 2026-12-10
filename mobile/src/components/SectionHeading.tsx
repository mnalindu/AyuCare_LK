import { Pressable, View } from 'react-native';

import { createThemedStyles } from '@/theme';

import { AppText } from './AppText';

export type SectionHeadingProps = {
  /** Small uppercase line above the title. */
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Text on photos (white). */
  onImage?: boolean;
};

/** Eyebrow + title + optional subtitle and "See all" style action. */
export function SectionHeading({ eyebrow, title, subtitle, actionLabel, onAction, onImage = false }: SectionHeadingProps) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        {eyebrow ? (
          <AppText variant="eyebrow" color={onImage ? 'onImage' : 'primary'} numberOfLines={1}>
            {eyebrow.toUpperCase()}
          </AppText>
        ) : null}
        <AppText variant="h2" color={onImage ? 'onImage' : 'textStrong'} accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="bodySmall" color={onImage ? 'onImage' : 'textMuted'}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={actionLabel} hitSlop={8} style={styles.action}>
          <AppText variant="label" color={onImage ? 'onImage' : 'primary'}>
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles(({ spacing, touch }) => ({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  text: { flex: 1, gap: spacing.xxs },
  action: { minHeight: touch.minSize, justifyContent: 'center', paddingHorizontal: spacing.xs },
}));
