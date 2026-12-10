import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { AppText, Avatar, Card, StatusBadge } from '@/components';
import { t } from '@/i18n';
import { formatTime12, formatTimestamp, relativeDayLabel } from '@/lib/datetime';
import { createThemedStyles, spacing, useTheme } from '@/theme';
import type { Appointment, StatusEvent } from '@/types';

export function doctorTitle(fullName: string): string {
  return t('common.dr', { name: fullName.replace(/^dr\.?\s+/i, '') });
}

export function appointmentWhen(a: { date: string; time: string }): string {
  return t('appointments.when', { date: relativeDayLabel(a.date), time: formatTime12(a.time) });
}

export function AppointmentCard({ appointment, onPress }: { appointment: Appointment; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const doctor = doctorTitle(appointment.doctor.fullName);
  const when = appointmentWhen(appointment);
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${doctor}, ${appointment.doctor.specialty}, ${when}, ${t(`status.${appointment.status}`)}`}
      testID={`appointment-${appointment.id}`}
    >
      <View style={styles.row}>
        <Avatar name={appointment.doctor.fullName} />
        <View style={styles.flex}>
          <AppText variant="bodyStrong" numberOfLines={2}>
            {doctor}
          </AppText>
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {appointment.doctor.specialty}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </View>
      <View style={styles.meta}>
        <View style={styles.when}>
          <Ionicons name="time-outline" size={16} color={colors.textMuted} />
          <AppText variant="label" tabular>
            {when}
          </AppText>
        </View>
        <StatusBadge kind="appointment" status={appointment.status} />
      </View>
    </Card>
  );
}

/** Vertical status history. */
export function StatusTimeline({ events }: { events: StatusEvent[] }) {
  const styles = useStyles();
  return (
    <View style={styles.timeline}>
      {events.map((e, i) => (
        <View key={`${e.status}-${e.at}`} style={styles.event} accessible accessibilityLabel={`${t(`status.${e.status}`)}, ${formatTimestamp(e.at)}`}>
          <View style={styles.rail}>
            <View style={[styles.dot, i === events.length - 1 ? styles.dotCurrent : null]} />
            {i < events.length - 1 ? <View style={styles.line} /> : null}
          </View>
          <View style={styles.eventText}>
            <AppText variant="bodyStrong">{t(`status.${e.status}`)}</AppText>
            <AppText variant="caption" color="textMuted" tabular>
              {formatTimestamp(e.at)}
            </AppText>
          </View>
        </View>
      ))}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors }) => ({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm },
  when: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 1 },
  timeline: { gap: 0 },
  event: { flexDirection: 'row', gap: spacing.md },
  rail: { width: 14, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.borderStrong, marginTop: 7 },
  dotCurrent: { backgroundColor: colors.primary, width: 12, height: 12, borderRadius: 6 },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 2 },
  eventText: { flex: 1, paddingBottom: spacing.md },
}));
