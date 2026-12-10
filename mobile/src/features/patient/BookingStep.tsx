import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Avatar, Card, Screen } from '@/components';
import { t } from '@/i18n';
import { spacing } from '@/theme';

import type { BookingDraft } from './bookingDraft';
import { doctorTitle } from './components';

/** Step numbers differ: booking has 5 steps, rescheduling skips doctor and reason (3 steps). */
export function stepInfo(mode: BookingDraft['mode'], step: 'doctor' | 'date' | 'time' | 'reason' | 'review') {
  const order = mode === 'book' ? ['doctor', 'date', 'time', 'reason', 'review'] : ['date', 'time', 'review'];
  return { step: Math.max(1, order.indexOf(step) + 1), total: order.length };
}

export function BookingStep({
  draft,
  step,
  title,
  children,
  footer,
  refreshing,
  onRefresh,
}: {
  draft: BookingDraft;
  step: 'doctor' | 'date' | 'time' | 'reason' | 'review';
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const info = stepInfo(draft.mode, step);
  return (
    <Screen edges={['left', 'right']} footer={footer} refreshing={refreshing} onRefresh={onRefresh}>
      <View style={styles.head}>
        <AppText variant="caption" color="textMuted">
          {t('book.step', { step: info.step, total: info.total })}
        </AppText>
        <AppText variant="title" accessibilityRole="header">
          {title}
        </AppText>
      </View>
      {draft.doctor && step !== 'doctor' ? (
        <Card tone="muted">
          <View style={styles.doctor}>
            <Avatar name={draft.doctor.fullName} size={40} />
            <View style={styles.flex}>
              <AppText variant="bodyStrong">{doctorTitle(draft.doctor.fullName)}</AppText>
              <AppText variant="caption" color="textMuted">
                {draft.doctor.specialty}
              </AppText>
            </View>
          </View>
        </Card>
      ) : null}
      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.xxs },
  doctor: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
});
