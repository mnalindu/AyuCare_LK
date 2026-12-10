import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { AppText, Button, Card, EmptyState, ErrorState, Screen, SectionHeader, SkeletonCard, type IconName } from '@/components';
import { BranchChip } from '@/features/directory/components';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { AppointmentCard } from '@/features/patient/components';
import { useAppointments, useMyQueue } from '@/features/patient/hooks';
import { aheadLabel } from '@/features/patient/queue';
import { AccountMenuButton } from '@/features/shared/AccountMenu';
import { t } from '@/i18n';
import { colomboHour, formatDate, todayColombo } from '@/lib/datetime';
import { firstName } from '@/lib/format';
import { useSession } from '@/session/session';
import { createThemedStyles, radius, spacing, touch, useTheme } from '@/theme';

function greeting(name: string): string {
  const h = colomboHour();
  if (h < 12) return t('home.greeting.morning', { name });
  if (h < 17) return t('home.greeting.afternoon', { name });
  return t('home.greeting.evening', { name });
}

function startBooking() {
  bookingDraft.startBooking();
  router.push('/book');
}

function QuickAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.action, pressed ? styles.pressed : null]}
    >
      <Ionicons name={icon} size={24} color={colors.primary} />
      <AppText variant="label" align="center" numberOfLines={2}>
        {label}
      </AppText>
    </Pressable>
  );
}

export default function PatientHome() {
  const styles = useStyles();
  const { user } = useSession();
  const upcoming = useAppointments('upcoming');
  const queue = useMyQueue(30_000);
  const today = todayColombo();
  const next = upcoming.data?.[0];

  const refreshing = (upcoming.isRefetching || queue.isRefetching) && !upcoming.isLoading;
  const onRefresh = () => {
    upcoming.refetch().catch(() => undefined);
    queue.refetch().catch(() => undefined);
  };

  return (
    <Screen
      title={greeting(firstName(user?.fullName ?? ''))}
      subtitle={formatDate(today, 'long')}
      headerRight={<AccountMenuButton />}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <BranchChip onPress={() => router.push('/branch-picker')} />
      {queue.data && queue.data.status !== 'COMPLETED' ? (
        <Card
          tone="primary"
          onPress={() => router.push('/queue')}
          accessibilityLabel={`${t('home.todayQueue')}: ${queue.data.queueNumber}, ${t(`queue.status.${queue.data.status}`)}`}
          testID="home-queue-card"
        >
          <AppText variant="label" color="textOnPrimary">
            {t('home.todayQueue')}
          </AppText>
          <View style={styles.queueRow}>
            <AppText variant="display" color="textOnPrimary" tabular>
              {queue.data.queueNumber}
            </AppText>
            <View style={styles.flex}>
              <AppText variant="bodyStrong" color="textOnPrimary">
                {queue.data.status === 'WAITING' ? aheadLabel(queue.data.patientsAhead) : t(`queue.status.${queue.data.status}`)}
              </AppText>
              <AppText variant="caption" color="textOnPrimary">
                {t('home.viewQueue')}
              </AppText>
            </View>
          </View>
        </Card>
      ) : null}

      <SectionHeader title={t('home.nextAppointment')} />
      {upcoming.isLoading ? (
        <SkeletonCard />
      ) : upcoming.isError && !upcoming.data ? (
        <ErrorState error={upcoming.error} onRetry={() => upcoming.refetch()} retrying={upcoming.isRefetching} />
      ) : next ? (
        <View style={styles.gap}>
          <AppointmentCard appointment={next} onPress={() => router.push(`/appointment/${next.id}`)} />
          {next.date === today && !queue.data ? (
            <Button label={t('home.viewQueue')} variant="secondary" icon="people-outline" onPress={() => router.push('/queue')} />
          ) : null}
        </View>
      ) : (
        <Card>
          <EmptyState
            title={t('home.noUpcoming')}
            body={t('home.noUpcomingBody')}
            actionLabel={t('home.book')}
            onAction={startBooking}
          />
        </Card>
      )}

      <SectionHeader title={t('home.quickActions')} />
      <View style={styles.actions}>
        <QuickAction icon="add-circle-outline" label={t('home.action.book')} onPress={startBooking} />
        <QuickAction icon="calendar-outline" label={t('home.action.appointments')} onPress={() => router.push('/appointments')} />
        <QuickAction icon="person-outline" label={t('home.action.profile')} onPress={() => router.push('/profile')} />
      </View>

    </Screen>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  flex: { flex: 1 },
  gap: { gap: spacing.sm },
  queueRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: {
    flex: 1,
    minHeight: 88,
    minWidth: touch.minSize,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  pressed: { backgroundColor: colors.neutralBg },
}));
