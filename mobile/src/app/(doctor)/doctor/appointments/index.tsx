import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState, ErrorState, Screen, SegmentedControl, SkeletonList, TextField } from '@/components';
import { DoctorAppointmentRow } from '@/features/doctor/components';
import { useDoctorAppointments } from '@/features/doctor/hooks';
import { rangeDates, type DoctorRange } from '@/features/doctor/logic';
import { t } from '@/i18n';
import { relativeDayLabel, todayColombo } from '@/lib/datetime';
import { spacing } from '@/theme';

export default function DoctorAppointments() {
  const [range, setRange] = useState<DoctorRange>('today');
  const [search, setSearch] = useState('');
  const q = useDeferredValue(search.trim());
  const today = todayColombo();
  const { from, to } = rangeDates(range, today);
  const query = useDoctorAppointments(from, to, q);

  return (
    <Screen edges={['left', 'right']} refreshing={query.isRefetching && !query.isLoading} onRefresh={() => query.refetch()}>
      <SegmentedControl
        accessibilityLabel={t('doctor.appts.title')}
        value={range}
        onChange={setRange}
        options={[
          { value: 'today', label: t('doctor.range.today') },
          { value: 'tomorrow', label: t('doctor.range.tomorrow') },
          { value: 'week', label: t('doctor.range.week') },
        ]}
      />
      <TextField label={t('doctor.appts.search')} value={search} onChangeText={setSearch} autoCorrect={false} returnKeyType="search" />
      {query.isLoading ? (
        <SkeletonList count={4} />
      ) : query.isError && !query.data ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isRefetching} />
      ) : !query.data?.length ? (
        <EmptyState title={q ? t('doctor.appts.emptySearch') : t('doctor.appts.empty')} icon={q ? 'search-outline' : 'calendar-clear-outline'} />
      ) : (
        <View style={styles.list}>
          {query.data.map((a) => (
            <DoctorAppointmentRow
              key={a.id}
              appointment={a}
              showDate={range === 'week' ? relativeDayLabel(a.date, today) : undefined}
              onPress={() => router.push(`/doctor/appointments/${a.id}`)}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
});
