import { View } from 'react-native';

import { AppText, Avatar, Badge, ConfirmSheet, KeyValueRow } from '@/components';
import { t, type StringKey } from '@/i18n';
import { createThemedStyles } from '@/theme';
import type { PublicDoctor } from '@/types';

import { orderWeekdays } from './searchLogic';

export type DoctorProfileSheetProps = {
  doctor: PublicDoctor | null;
  /** Signed out: explain that sign-in comes first. */
  signInFirst: boolean;
  onBook: (doctor: PublicDoctor) => void;
  onClose: () => void;
};

function weekdayLabel(day: number): string {
  return t(`weekday.${day}` as StringKey);
}

/** Public doctor profile (name, specialty, usual days when published) with a Book action. */
export function DoctorProfileSheet({ doctor, signInFirst, onBook, onClose }: DoctorProfileSheetProps) {
  const styles = useStyles();
  const days = doctor?.availableDays ? orderWeekdays(doctor.availableDays) : [];
  return (
    <ConfirmSheet
      visible={doctor !== null}
      title={doctor ? t('common.dr', { name: doctor.fullName }) : ''}
      confirmLabel={t('search.profile.book')}
      cancelLabel={t('common.close')}
      onConfirm={() => {
        if (doctor) onBook(doctor);
      }}
      onCancel={onClose}
    >
      {doctor ? (
        <View style={styles.body} testID="doctor-profile-sheet">
          <View style={styles.identity}>
            <Avatar name={doctor.fullName} size={56} />
            <View style={styles.flex}>
              <KeyValueRow label={t('search.profile.specialty')} value={doctor.specialty} />
            </View>
          </View>
          <View style={styles.days}>
            <AppText variant="caption" color="textMuted">
              {t('search.profile.days')}
            </AppText>
            {days.length ? (
              <View
                style={styles.chips}
                accessible
                accessibilityLabel={`${t('search.profile.days')}: ${days.map(weekdayLabel).join(', ')}`}
                testID="doctor-profile-days"
              >
                {days.map((d) => (
                  <Badge key={d} label={weekdayLabel(d)} tone="teal" />
                ))}
              </View>
            ) : (
              <AppText variant="bodySmall">{t('search.profile.daysUnknown')}</AppText>
            )}
          </View>
          {signInFirst ? (
            <AppText variant="bodySmall" color="textMuted">
              {t('search.profile.signInNote')}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </ConfirmSheet>
  );
}

const useStyles = createThemedStyles(({ spacing }) => ({
  body: { gap: spacing.md },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  days: { gap: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
}));
