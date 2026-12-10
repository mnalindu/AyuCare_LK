import { View } from 'react-native';

import { AppText, Card, CountUpText } from '@/components';
import { t } from '@/i18n';
import { formatDate } from '@/lib/datetime';
import { createThemedStyles } from '@/theme';

import type { TodayStats } from './logic';

function Stat({ label, value, suffix, testID }: { label: string; value: number; suffix?: string; testID: string }) {
  const styles = useStyles();
  const spoken = `${label}: ${value}${suffix ?? ''}`;
  return (
    <View style={styles.stat} accessible accessibilityLabel={spoken}>
      <CountUpText value={value} suffix={suffix} mode="firstLoad" variant="title" testID={testID} />
      <AppText variant="caption" color="textMuted" numberOfLines={2}>
        {label}
      </AppText>
    </View>
  );
}

/** Today's counts; they count up once when first shown. */
export function TodaySummary({ name, date, stats }: { name: string; date: string; stats: TodayStats }) {
  const styles = useStyles();
  return (
    <Card testID="doctor-summary">
      <AppText variant="h3" accessibilityRole="header">
        {t('doctor.greeting', { name })}
      </AppText>
      <AppText variant="label" color="textMuted">
        {formatDate(date, 'long')}
      </AppText>
      <View style={styles.stats}>
        <Stat label={t('doctor.stat.appointments')} value={stats.appointments} testID="stat-appointments" />
        <Stat label={t('doctor.stat.waiting')} value={stats.waiting} testID="stat-waiting" />
        <Stat label={t('doctor.stat.completed')} value={stats.completed} testID="stat-completed" />
        {stats.avgConsult !== null ? (
          <Stat
            label={t('doctor.stat.avgConsult')}
            value={stats.avgConsult}
            suffix={t('common.minutesShort', { count: '' })}
            testID="stat-avg"
          />
        ) : null}
      </View>
    </Card>
  );
}

const useStyles = createThemedStyles(({ colors, spacing, radius, touch }) => ({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  stat: {
    flexGrow: 1,
    flexBasis: '40%',
    minWidth: touch.minSize * 2,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xxs,
  },
}));
