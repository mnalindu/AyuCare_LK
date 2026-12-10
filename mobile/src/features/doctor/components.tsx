import { StyleSheet, View } from 'react-native';

import { AppText, Card, StatusBadge } from '@/components';
import { t } from '@/i18n';
import { formatTime12, minutesSince } from '@/lib/datetime';
import { spacing } from '@/theme';
import type { DoctorAppointment, QueueEntry } from '@/types';

export function DoctorAppointmentRow({
  appointment,
  onPress,
  showDate,
}: {
  appointment: DoctorAppointment;
  onPress: () => void;
  showDate?: string;
}) {
  const time = formatTime12(appointment.time);
  return (
    <Card
      onPress={onPress}
      testID={`doctor-appt-${appointment.id}`}
      accessibilityLabel={`${showDate ? `${showDate}, ` : ''}${time}, ${appointment.patient.fullName}, ${
        appointment.reason ?? t('appointments.noReason')
      }, ${t(`status.${appointment.status}`)}`}
    >
      <View style={styles.row}>
        <View style={styles.time}>
          <AppText variant="bodyStrong" tabular>
            {time}
          </AppText>
          {showDate ? (
            <AppText variant="small" color="textMuted">
              {showDate}
            </AppText>
          ) : null}
        </View>
        <View style={styles.flex}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {appointment.patient.fullName}
          </AppText>
          <AppText variant="caption" color="textMuted" numberOfLines={2}>
            {appointment.reason ?? t('appointments.noReason')}
          </AppText>
        </View>
      </View>
      <StatusBadge kind="appointment" status={appointment.status} />
    </Card>
  );
}

export function QueueRow({ entry, now }: { entry: QueueEntry; now: Date }) {
  const waited = entry.status === 'WAITING' && entry.checkedInAt ? minutesSince(entry.checkedInAt, now) : null;
  return (
    <View
      style={styles.queueRow}
      accessible
      accessibilityLabel={`${entry.queueNumber}, ${entry.patientDisplayName}, ${t(`priority.${entry.priority}`)}, ${t(
        `queue.status.${entry.status}`,
      )}${waited !== null ? `, ${t('doctor.queue.waitingFor', { minutes: waited })}` : ''}`}
      testID={`queue-row-${entry.id}`}
    >
      <AppText variant="heading" tabular style={styles.number}>
        {entry.queueNumber}
      </AppText>
      <View style={styles.flex}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {entry.patientDisplayName}
        </AppText>
        <View style={styles.badges}>
          <StatusBadge kind="queue" status={entry.status} />
          {entry.priority !== 'NORMAL' ? <StatusBadge kind="priority" status={entry.priority} /> : null}
        </View>
        {waited !== null ? (
          <AppText variant="caption" color="textMuted" tabular>
            {t('doctor.queue.waitingFor', { minutes: waited })}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: spacing.xxs },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  time: { minWidth: 76 },
  queueRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  number: { minWidth: 56 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
