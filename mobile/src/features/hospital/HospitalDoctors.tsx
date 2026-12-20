import type { UseQueryResult } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';

import { AppText, Avatar, Card, EmptyState, ErrorState, ListRow, SectionHeader, SkeletonCard } from '@/components';
import { isWaitingOffline } from '@/components/v3/NothingSaved';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { doctorTitle } from '@/features/patient/components';
import { t } from '@/i18n';
import { createThemedStyles } from '@/theme';
import type { PublicDoctor } from '@/types';

import { RowCard } from './HospitalDetails';

const SHOWN = 6;

function book({ id, fullName, specialty }: PublicDoctor): void {
  bookingDraft.startBooking();
  bookingDraft.setDoctor({ id, fullName, specialty });
  router.push('/book/date');
}

/** The first doctors of this branch. Pressing one starts a booking; F02 gives them their own page. */
export function HospitalDoctors({ doctors }: { doctors: UseQueryResult<PublicDoctor[]> }) {
  const styles = useStyles();
  const list = doctors.data;
  const all = () => router.push({ pathname: '/search', params: { filter: 'doctors' } });
  return (
    <View style={styles.section}>
      <SectionHeader title={t('hospital.doctors')} {...(list?.length ? { actionLabel: t('hospital.allDoctors'), onAction: all } : {})} />
      {list === undefined ? (
        doctors.isError ? (
          <Card>
            <ErrorState error={doctors.error} onRetry={() => doctors.refetch()} retrying={doctors.isRefetching} />
          </Card>
        ) : isWaitingOffline(doctors) ? (
          <AppText variant="body" color="textMuted">
            {t('hospital.doctorsNotSaved')}
          </AppText>
        ) : (
          <SkeletonCard lines={3} withBadge={false} />
        )
      ) : list.length === 0 ? (
        <Card>
          <EmptyState icon="people-outline" title={t('hospital.noDoctors')} />
        </Card>
      ) : (
        <RowCard
          rows={list.slice(0, SHOWN).map((d) => ({
            key: d.id,
            row: (
              <ListRow
                left={<Avatar name={d.fullName} />}
                title={doctorTitle(d.fullName)}
                subtitle={d.specialty}
                onPress={() => book(d)}
                accessibilityLabel={t('hospital.bookWith', { doctor: doctorTitle(d.fullName), specialty: d.specialty })}
                testID={`hospital-doctor-${d.id}`}
              />
            ),
          }))}
        />
      )}
    </View>
  );
}

const useStyles = createThemedStyles(({ spacing }) => ({ section: { gap: spacing.sm } }));
