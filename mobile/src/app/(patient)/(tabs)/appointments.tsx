import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { AppointmentScope } from '@/api';
import { Button, EmptyState, ErrorState, SegmentedControl, SkeletonList } from '@/components';
import { TabScreen } from '@/features/shared/TabScreen';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { AppointmentCard } from '@/features/patient/components';
import { useAppointments } from '@/features/patient/hooks';
import { t, type StringKey } from '@/i18n';
import { spacing } from '@/theme';

const EMPTY: Record<AppointmentScope, StringKey> = {
  upcoming: 'appointments.emptyUpcoming',
  past: 'appointments.emptyPast',
  cancelled: 'appointments.emptyCancelled',
};

function startBooking() {
  bookingDraft.startBooking();
  router.push('/book');
}

export default function AppointmentsScreen() {
  const [scope, setScope] = useState<AppointmentScope>('upcoming');
  const query = useAppointments(scope);

  return (
    <TabScreen
      title={t('appointments.title')}
      refreshing={query.isRefetching && !query.isLoading}
      onRefresh={() => query.refetch()}
    >
      <Button label={t('appointments.book')} icon="add" onPress={startBooking} testID="book-button" />
      <SegmentedControl
        accessibilityLabel={t('appointments.title')}
        value={scope}
        onChange={setScope}
        options={[
          { value: 'upcoming', label: t('appointments.upcoming') },
          { value: 'past', label: t('appointments.past') },
          { value: 'cancelled', label: t('appointments.cancelled') },
        ]}
      />
      {query.isLoading ? (
        <SkeletonList count={3} />
      ) : query.isError && !query.data ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isRefetching} />
      ) : !query.data?.length ? (
        <EmptyState
          title={t(EMPTY[scope])}
          actionLabel={scope === 'upcoming' ? t('home.book') : undefined}
          onAction={scope === 'upcoming' ? startBooking : undefined}
        />
      ) : (
        <View style={styles.list}>
          {query.data.map((a) => (
            <AppointmentCard key={a.id} appointment={a} onPress={() => router.push(`/appointment/${a.id}`)} />
          ))}
        </View>
      )}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
});
