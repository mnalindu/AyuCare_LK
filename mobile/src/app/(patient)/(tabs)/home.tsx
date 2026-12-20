import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useIsFocused } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import {
  AnimatedPressable,
  AppText,
  Button,
  Card,
  CountUpText,
  EmptyState,
  ErrorState,
  ProgressRing,
  SectionHeader,
  SkeletonCard,
  type IconName,
} from '@/components';
import { heroImages } from '@/config/media';
import { useBranchInfo } from '@/features/hospital/hooks';
import { HospitalTiles } from '@/features/hospital/HospitalTiles';
import { useCarouselAutoplay } from '@/features/landing/HeroCarousel';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { AppointmentCard } from '@/features/patient/components';
import { greeting } from '@/features/patient/greeting';
import { useAppointments, useMyQueue } from '@/features/patient/hooks';
import { aheadLabel } from '@/features/patient/queue';
import { TabScreen } from '@/features/shared/TabScreen';
import { t } from '@/i18n';
import { formatDate, todayColombo } from '@/lib/datetime';
import { firstName } from '@/lib/format';
import { useAppActive } from '@/lib/hooks';
import { useSession } from '@/session/session';
import { createThemedStyles, useTheme } from '@/theme';
import type { PatientQueue } from '@/types';

function startBooking() {
  bookingDraft.startBooking();
  router.push('/book');
}

/** Compact hero: three photos that rotate (still with reduce motion), greeting and date over a scrim. */
function HeroCard({ name }: { name: string }) {
  const styles = useStyles();
  const { colors, motion } = useTheme();
  const reduce = useReducedMotion();
  const focused = useIsFocused();
  const appActive = useAppActive();
  const images = heroImages.slice(0, motion.homeHero.images);
  const [index] = useCarouselAutoplay(images.length, motion.hero.interval, !reduce && focused && appActive);
  const image = images[index];
  return (
    <View style={styles.hero} testID="home-hero">
      {image && image.kind === 'image' ? (
        <Image
          source={image.source}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={{ duration: reduce ? motion.duration.base : motion.hero.crossfade, effect: 'cross-dissolve' }}
          style={StyleSheet.absoluteFill}
          accessible={false}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.heroPlaceholder]} />
      )}
      <LinearGradient pointerEvents="none" colors={[colors.transparent, colors.scrim]} style={StyleSheet.absoluteFill} />
      <View style={styles.heroText}>
        <AppText variant="h2" color="onImage" accessibilityRole="header" testID="home-greeting">
          {greeting(name)}
        </AppText>
        <AppText variant="label" color="onImage">
          {formatDate(todayColombo(), 'long')}
        </AppText>
      </View>
    </View>
  );
}

function QueueCard({ queue }: { queue: PatientQueue }) {
  const styles = useStyles();
  const progress = queue.progress ?? (queue.status === 'CALLED' || queue.status === 'IN_CONSULTATION' ? 1 : null);
  const statusLine = queue.status === 'WAITING' ? aheadLabel(queue.patientsAhead) : t(`queue.status.${queue.status}`);
  return (
    <Card
      onPress={() => router.push('/queue')}
      accessibilityLabel={`${t('home.todayQueue')}: ${queue.queueNumber}, ${statusLine}`}
      testID="home-queue-card"
    >
      <View style={styles.queueRow}>
        <ProgressRing
          progress={progress}
          accessibilityLabel={progress !== null ? t('home.queueProgress', { percent: Math.round(progress * 100) }) : undefined}
        >
          <AppText variant="small" color="textMuted">
            {t('home.queueNumber')}
          </AppText>
          <AppText variant="h3" tabular numberOfLines={1}>
            {queue.queueNumber}
          </AppText>
        </ProgressRing>
        <View style={styles.flex}>
          <AppText variant="label" color="textMuted">
            {t('home.todayQueue')}
          </AppText>
          {queue.status === 'WAITING' && queue.patientsAhead > 0 ? (
            <View style={styles.aheadRow}>
              <CountUpText value={queue.patientsAhead} mode="change" variant="h2" color="primary" accessibilityLabel={statusLine} />
              <AppText variant="bodyStrong" style={styles.aheadText}>
                {t(queue.patientsAhead === 1 ? 'home.aheadWord.one' : 'home.aheadWord.other')}
              </AppText>
            </View>
          ) : (
            <AppText variant="bodyStrong">{statusLine}</AppText>
          )}
          <AppText variant="caption" color="primary">
            {t('home.viewQueue')}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

function QuickAction({ icon, label, onPress, testID }: { icon: IconName; label: string; onPress: () => void; testID: string }) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  return (
    <AnimatedPressable onPress={onPress} accessibilityLabel={label} style={styles.action} testID={testID}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={iconSize.lg} color={colors.primary} />
      </View>
      <AppText variant="label" align="center" numberOfLines={2}>
        {label}
      </AppText>
    </AnimatedPressable>
  );
}

export default function PatientHome() {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const { user } = useSession();
  const upcoming = useAppointments('upcoming');
  const queue = useMyQueue(30_000);
  const hospital = useBranchInfo();
  const today = todayColombo();
  const next = upcoming.data?.[0];

  const refreshing = (upcoming.isRefetching || queue.isRefetching) && !upcoming.isLoading;
  const onRefresh = () => {
    upcoming.refetch().catch(() => undefined);
    queue.refetch().catch(() => undefined);
    hospital.refetch().catch(() => undefined);
  };

  return (
    <TabScreen title={t('tab.home')} refreshing={refreshing} onRefresh={onRefresh}>
      <HeroCard name={firstName(user?.fullName ?? '')} />

      {queue.data && queue.data.status !== 'COMPLETED' ? <QueueCard queue={queue.data} /> : null}

      <SectionHeader title={t('home.nextAppointment')} />
      {upcoming.isLoading ? (
        <SkeletonCard />
      ) : upcoming.isError && !upcoming.data ? (
        <ErrorState error={upcoming.error} onRetry={() => upcoming.refetch()} retrying={upcoming.isRefetching} />
      ) : next ? (
        <View style={styles.gap}>
          <LinearGradient colors={[colors.primary, colors.accent]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.accentBorder}>
            <AppointmentCard appointment={next} onPress={() => router.push(`/appointment/${next.id}`)} />
          </LinearGradient>
          {next.date === today && !queue.data ? (
            <Button label={t('home.viewQueue')} variant="secondary" icon="people-outline" onPress={() => router.push('/queue')} />
          ) : null}
        </View>
      ) : (
        <Card>
          <EmptyState title={t('home.noUpcoming')} body={t('home.noUpcomingBody')} actionLabel={t('home.book')} onAction={startBooking} />
        </Card>
      )}

      <SectionHeader title={t('home.quickActions')} />
      <View style={styles.grid}>
        <QuickAction icon="add-circle-outline" label={t('home.action.book')} onPress={startBooking} testID="home-action-book" />
        <QuickAction icon="calendar-outline" label={t('home.action.appointments')} onPress={() => router.push('/appointments')} testID="home-action-appointments" />
        <QuickAction icon="people-outline" label={t('home.action.queue')} onPress={() => router.push('/queue')} testID="home-action-queue" />
        <QuickAction icon="person-outline" label={t('home.action.profile')} onPress={() => router.push('/profile')} testID="home-action-profile" />
      </View>

      <AnimatedPressable
        onPress={() => router.push('/search')}
        accessibilityLabel={t('home.findDoctor')}
        accessibilityHint={t('home.findDoctorBody')}
        style={styles.findRow}
        testID="home-find-doctor"
      >
        <View style={styles.actionIcon}>
          <Ionicons name="search-outline" size={iconSize.md} color={colors.primary} />
        </View>
        <View style={styles.flex}>
          <AppText variant="bodyStrong">{t('home.findDoctor')}</AppText>
          <AppText variant="caption" color="textMuted">
            {t('home.findDoctorBody')}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={iconSize.md} color={colors.textMuted} />
      </AnimatedPressable>

      <HospitalTiles />
    </TabScreen>
  );
}

const useStyles = createThemedStyles(({ colors, spacing, radius, touch, elevation }) => ({
  flex: { flex: 1 },
  gap: { gap: spacing.sm },
  hero: {
    height: touch.minSize * 3.5,
    borderRadius: radius.card,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: colors.surfaceAlt,
  },
  heroPlaceholder: { backgroundColor: colors.primary },
  heroText: { padding: spacing.lg, gap: spacing.xxs },
  queueRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  aheadRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs },
  aheadText: { flexShrink: 1 },
  accentBorder: { borderRadius: radius.card + spacing.xxs, padding: spacing.xxs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  action: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: touch.minSize * 2,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    ...elevation.level1,
  },
  actionIcon: {
    width: touch.minSize - spacing.sm,
    height: touch.minSize - spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  findRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.minSize + spacing.lg,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
}));
