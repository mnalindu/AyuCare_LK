import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, KeyValueRow, Screen, SkeletonCard, StatusBadge } from '@/components';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { doctorTitle } from '@/features/patient/components';
import { useAppointment } from '@/features/patient/hooks';
import { VisitExtras } from '@/features/patient/VisitExtras';
import { t } from '@/i18n';
import { formatDate, formatTime12 } from '@/lib/datetime';
import { createThemedStyles, spacing, useTheme } from '@/theme';

export default function BookingSuccess() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { id = '', mode } = useLocalSearchParams<{ id: string; mode?: string }>();
  const appointment = useAppointment(id);
  const a = appointment.data;

  // The draft is done: clear it so the next booking starts fresh.
  useEffect(() => {
    bookingDraft.reset();
  }, []);

  return (
    <Screen
      edges={['left', 'right', 'bottom']}
      footer={
        <>
          <Button label={t('book.viewAppointments')} onPress={() => router.dismissTo('/appointments')} />
          <Button label={t('book.backHome')} variant="ghost" onPress={() => router.dismissTo('/home')} />
        </>
      }
    >
      <View style={styles.hero} accessibilityLiveRegion="polite">
        <View style={styles.icon}>
          <Ionicons name="checkmark" size={36} color={colors.success} />
        </View>
        <AppText variant="title" align="center" accessibilityRole="header">
          {mode === 'reschedule' ? t('book.rescheduleSuccessTitle') : t('book.successTitle')}
        </AppText>
        <AppText variant="body" color="textMuted" align="center">
          {t('book.successBody')}
        </AppText>
      </View>
      {a ? (
        <Card>
          <KeyValueRow label={t('book.doctor')} value={`${doctorTitle(a.doctor.fullName)}, ${a.doctor.specialty}`} />
          <KeyValueRow label={t('book.date')} value={formatDate(a.date, 'long')} />
          <KeyValueRow label={t('book.time')} value={formatTime12(a.time)} />
          <StatusBadge kind="appointment" status={a.status} />
        </Card>
      ) : (
        <SkeletonCard />
      )}
      {a ? <VisitExtras appointment={a} /> : null}
    </Screen>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  hero: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.xl },
  icon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
