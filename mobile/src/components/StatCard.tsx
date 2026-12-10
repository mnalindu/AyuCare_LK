import { View } from 'react-native';

import { createThemedStyles } from '@/theme';

import { AppText } from './AppText';

export function StatCard({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.card} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="title" tabular numberOfLines={1}>
        {value}
      </AppText>
      <AppText variant="caption" color="textMuted" numberOfLines={2}>
        {label}
      </AppText>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing }) => ({
  card: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 140,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xxs,
  },
}));
