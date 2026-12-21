import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  Card,
  EmptyState,
  ErrorState,
  KeyValueRow,
  ListRow,
  Screen,
  SectionHeader,
  SkeletonCard,
} from '@/components';
import { FavouriteButton } from '@/components/v3/FavouriteButton';
import { isWaitingOffline, NothingSaved } from '@/components/v3/NothingSaved';
import { DoctorTodayCard } from '@/features/hospital/DoctorTodayCard';
import { useDoctor, useDoctorToday, useWeekAvailability } from '@/features/hospital/doctorHooks';
import { useFavourites } from '@/features/hospital/favourites';
import { RowCard } from '@/features/hospital/HospitalDetails';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { doctorTitle } from '@/features/patient/components';
import { t, type StringKey } from '@/i18n';
import { formatDate, relativeDayLabel } from '@/lib/datetime';
import { formatLkr } from '@/lib/money';
import { useToday } from '@/lib/useToday';
import { createThemedStyles } from '@/theme';
import type { PublicDoctor } from '@/types';

/** Monday first, as on the search page. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

function startBooking(d: PublicDoctor, date?: string): void {
  bookingDraft.startBooking();
  bookingDraft.setDoctor({ id: d.id, fullName: d.fullName, specialty: d.specialty });
  if (date) bookingDraft.setDate(date);
  router.push(date ? '/book/time' : '/book/date');
}

export default function DoctorScreen() {
  const styles = useStyles();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const today = useToday();
  const { doctor, ...list } = useDoctor(id);
  const session = useDoctorToday(doctor ? id : '');
  const week = useWeekAvailability(doctor ? id : '', today);
  const favourites = useFavourites();

  const onRefresh = () => {
    list.refetch().catch(() => undefined);
    session.refetch().catch(() => undefined);
    week.refetch().catch(() => undefined);
  };

  if (doctor === undefined) {
    return (
      <Screen edges={['left', 'right']}>
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} retrying={list.isRefetching} />
        ) : isWaitingOffline(list) ? (
          <NothingSaved />
        ) : (
          <SkeletonCard lines={3} />
        )}
      </Screen>
    );
  }
  if (doctor === null) {
    return (
      <Screen edges={['left', 'right']}>
        <EmptyState
          icon="person-outline"
          title={t('doctor.notFound')}
          body={t('doctor.notFoundBody')}
          actionLabel={t('hospital.allDoctors')}
          onAction={() => router.replace({ pathname: '/search', params: { filter: 'doctors' } })}
        />
      </Screen>
    );
  }

  const days = doctor.availableDays ? WEEK.filter((d) => doctor.availableDays?.includes(d)) : [];
  const favourite = favourites.isFavourite(doctor.id);
  const free = week.data ?? [];

  return (
    <Screen edges={['left', 'right']} refreshing={list.isRefetching} onRefresh={onRefresh} testID="doctor-screen">
      <Card>
        <View style={styles.identity}>
          <Avatar name={doctor.fullName} size={56} />
          <View style={styles.flex}>
            <AppText variant="title" accessibilityRole="header">
              {doctorTitle(doctor.fullName)}
            </AppText>
            <AppText variant="body" color="textMuted">
              {doctor.specialty}
            </AppText>
          </View>
          <FavouriteButton
            label={t('doctor.favourite')}
            on={favourite}
            disabled={!favourites.ready}
            onPress={() => favourites.toggle(doctor.id)}
            testID="doctor-favourite"
          />
        </View>
        {days.length ? <KeyValueRow label={t('doctor.days')} value={days.map((d) => t(`weekday.${d}` as StringKey)).join(', ')} /> : null}
        {doctor.room ? <KeyValueRow label={t('doctor.room')} value={doctor.room} /> : null}
        {typeof doctor.feeCents === 'number' ? <KeyValueRow label={t('doctor.fee')} value={formatLkr(doctor.feeCents)} /> : null}
        <Button label={t('home.book')} icon="calendar-outline" onPress={() => startBooking(doctor)} />
      </Card>

      <DoctorTodayCard today={session} date={today} />

      <View style={styles.section}>
        <SectionHeader title={t('doctor.week')} />
        {week.data ? (
          free.length === 0 ? (
            <Card>
              <EmptyState icon="calendar-outline" title={t('doctor.weekNone')} />
            </Card>
          ) : (
            <RowCard
              rows={free.map((d) => ({
                key: d.date,
                row: (
                  <ListRow
                    title={relativeDayLabel(d.date, today)}
                    subtitle={relativeDayLabel(d.date, today) === formatDate(d.date) ? undefined : formatDate(d.date)}
                    meta={d.freeCount > 0 ? t('doctor.free', { count: d.freeCount }) : t('doctor.full')}
                    onPress={d.freeCount > 0 ? () => startBooking(doctor, d.date) : undefined}
                    testID={`free-day-${d.date}`}
                  />
                ),
              }))}
            />
          )
        ) : week.isError ? (
          <Card>
            <ErrorState error={week.error} onRetry={() => week.refetch()} retrying={week.isRefetching} />
          </Card>
        ) : isWaitingOffline(week) ? (
          <Card>
            <NothingSaved />
          </Card>
        ) : (
          <SkeletonCard lines={2} withBadge={false} />
        )}
      </View>
    </Screen>
  );
}

const useStyles = createThemedStyles(({ spacing }) => ({
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: spacing.xxs },
  section: { gap: spacing.sm },
}));
