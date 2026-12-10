import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Avatar, Card, EmptyState, ErrorState, SkeletonList, TextField } from '@/components';
import { bookingDraft, useBookingDraft } from '@/features/patient/bookingDraft';
import { BookingStep } from '@/features/patient/BookingStep';
import { doctorTitle } from '@/features/patient/components';
import { useDoctors } from '@/features/patient/hooks';
import { t } from '@/i18n';
import { formatDate, relativeDayLabel } from '@/lib/datetime';
import { spacing } from '@/theme';

export default function ChooseDoctor() {
  const draft = useBookingDraft();
  const doctors = useDoctors();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = doctors.data ?? [];
    if (!q) return list;
    return list.filter((d) => d.fullName.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q));
  }, [doctors.data, search]);

  return (
    <BookingStep
      draft={draft}
      step="doctor"
      title={t('book.chooseDoctor')}
      refreshing={doctors.isRefetching && !doctors.isLoading}
      onRefresh={() => doctors.refetch()}
    >
      <TextField
        label={t('book.searchDoctor')}
        value={search}
        onChangeText={setSearch}
        autoCorrect={false}
        returnKeyType="search"
      />
      {doctors.isLoading ? (
        <SkeletonList count={4} lines={1} />
      ) : doctors.isError && !doctors.data ? (
        <ErrorState error={doctors.error} onRetry={() => doctors.refetch()} retrying={doctors.isRefetching} />
      ) : !filtered.length ? (
        <EmptyState title={t('book.noDoctors')} icon="search-outline" />
      ) : (
        <View style={styles.list}>
          {filtered.map((d) => {
            const hint = d.nextAvailableDate
              ? t('book.nextAvailable', { date: relativeDayLabel(d.nextAvailableDate) })
              : t('book.noAvailability');
            return (
              <Card
                key={d.id}
                testID={`doctor-${d.id}`}
                onPress={() => {
                  bookingDraft.setDoctor({ id: d.id, fullName: d.fullName, specialty: d.specialty });
                  router.push('/book/date');
                }}
                accessibilityLabel={`${doctorTitle(d.fullName)}, ${d.specialty}, ${hint}`}
              >
                <View style={styles.row}>
                  <Avatar name={d.fullName} />
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">{doctorTitle(d.fullName)}</AppText>
                    <AppText variant="caption" color="textMuted">
                      {d.specialty}
                    </AppText>
                    <AppText variant="caption" color={d.nextAvailableDate ? 'success' : 'textMuted'}>
                      {hint}
                    </AppText>
                  </View>
                </View>
                {d.nextAvailableDate && draft.doctor?.id === d.id && draft.date ? (
                  <AppText variant="small" color="primary">
                    {formatDate(draft.date, 'medium')}
                  </AppText>
                ) : null}
              </Card>
            );
          })}
        </View>
      )}
    </BookingStep>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: spacing.xxs },
});
