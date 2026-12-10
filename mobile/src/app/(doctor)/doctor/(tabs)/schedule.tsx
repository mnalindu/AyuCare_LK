import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Badge, Card, DateStrip, EmptyState, ErrorState, SectionHeader, Skeleton, SkeletonCard } from '@/components';
import { TabScreen } from '@/features/shared/TabScreen';
import { useSchedule } from '@/features/doctor/hooks';
import { t } from '@/i18n';
import { addDays, formatDate, formatTime12, todayColombo, weekRange } from '@/lib/datetime';
import { createThemedStyles, radius, spacing } from '@/theme';

export default function DoctorSchedule() {
  const styles = useStyles();
  const today = todayColombo();
  // This week and next week, Monday to Sunday.
  const from = weekRange(today).from;
  const to = addDays(from, 13);
  const [selected, setSelected] = useState(today);
  const query = useSchedule(from, to);
  const days = query.data?.days ?? [];
  const day = days.find((d) => d.date === selected);
  const dates = Array.from({ length: 14 }, (_, i) => addDays(from, i));
  const byDate = new Map(days.map((d) => [d.date, d]));

  return (
    <TabScreen title={t('doctor.schedule.title')} refreshing={query.isRefetching && !query.isLoading} onRefresh={() => query.refetch()}>
      <AppText variant="caption" color="textMuted">
        {t('doctor.schedule.note')}
      </AppText>
      {query.isLoading ? (
        <>
          <Skeleton height={80} rounded={12} />
          <SkeletonCard lines={3} />
        </>
      ) : query.isError && !query.data ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isRefetching} />
      ) : (
        <>
          <DateStrip
            dates={dates}
            selected={selected}
            onSelect={setSelected}
            caption={(date) => {
              const d = byDate.get(date);
              if (!d?.available) return '—';
              return String(d.bookedCount);
            }}
          />
          {day ? (
            <Card>
              <AppText variant="heading">{formatDate(day.date, 'long')}</AppText>
              {!day.available ? (
                <>
                  <Badge tone="neutral" label={t('doctor.schedule.notAvailable')} />
                  {day.note ? (
                    <AppText variant="body" color="textMuted">
                      {day.note}
                    </AppText>
                  ) : null}
                </>
              ) : (
                <>
                  <View style={styles.badges}>
                    <Badge tone="teal" label={t('doctor.schedule.booked', { count: day.bookedCount })} />
                    <Badge tone="success" label={t('doctor.schedule.free', { count: day.freeCount })} />
                  </View>
                  <SectionHeader title={t('doctor.schedule.blocks')} />
                  {day.blocks.map((b) => (
                    <AppText key={`${b.start}-${b.end}`} variant="body" tabular>
                      {`${formatTime12(b.start)} – ${formatTime12(b.end)}`}
                    </AppText>
                  ))}
                  <SectionHeader title={t('doctor.schedule.slots')} />
                  <View style={styles.slots}>
                    {day.slots.map((s) => (
                      <View
                        key={s.time}
                        style={[styles.slot, s.booked ? styles.slotBooked : null]}
                        accessible
                        accessibilityLabel={`${formatTime12(s.time)}, ${s.booked ? (s.patientInitials ?? '') : t('doctor.schedule.freeSlot')}`}
                      >
                        <AppText variant="label" tabular>
                          {formatTime12(s.time)}
                        </AppText>
                        <AppText variant="small" color={s.booked ? 'primary' : 'textMuted'}>
                          {s.booked ? (s.patientInitials ?? '•') : t('doctor.schedule.freeSlot')}
                        </AppText>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </Card>
          ) : (
            <EmptyState title={t('doctor.schedule.noBlocks')} />
          )}
        </>
      )}
    </TabScreen>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: {
    minWidth: 96,
    flexGrow: 1,
    flexBasis: '30%',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.button,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  slotBooked: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
}));
