import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, useWindowDimensions, View } from 'react-native';

import { AppText, Badge, Button, Card, useToast } from '@/components';
import { t } from '@/i18n';
import { callUrl, directionsUrl, openLink } from '@/lib/openLinks';
import { useToday } from '@/lib/useToday';
import { createThemedStyles, useTheme } from '@/theme';
import type { Branch, BranchInfo } from '@/types';

import { todayHours } from './openingHours';

/** From this text size on, two buttons do not fit beside each other on a small phone. */
const LARGE_TEXT = 1.3;

/** Opens the app of the phone for a link and says so when there is none. */
export function useOpenLink(): (url: string) => Promise<void> {
  const toast = useToast();
  return async (url) => {
    if (!(await openLink(url))) toast.show(t('hospital.openFailed'), 'error');
  };
}

/** Name, city, today's hours and the quick buttons. Until the details arrive, name and city come from the chosen branch. */
export function HospitalHeader({ branch, info, onBook }: { branch: Branch; info: BranchInfo | undefined; onBook: () => void }) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const open = useOpenLink();
  const today = useToday();
  const button = useWindowDimensions().fontScale > LARGE_TEXT ? styles.wideButton : styles.button;
  const { name, city } = info ?? branch;
  const call = info ? callUrl(info.contact.phone) : null;
  const directions = info ? directionsUrl({ name, address: info.contact.address, location: info.location }, Platform.OS) : null;
  const hours = info ? todayHours(info.openingHours, today) : null;
  return (
    <Card>
      <View style={styles.titleRow}>
        <View style={styles.flex}>
          {info?.chainName ? (
            <AppText variant="caption" color="textMuted">
              {info.chainName}
            </AppText>
          ) : null}
          <AppText variant="title" accessibilityRole="header">
            {name}
          </AppText>
          {city !== name ? (
            <AppText variant="body" color="textMuted">
              {city}
            </AppText>
          ) : null}
        </View>
        {branch.isSample ? <Badge label={t('landing.sample')} tone="info" /> : null}
      </View>
      {hours ? (
        <View style={styles.hours} accessible testID="hospital-today">
          <Ionicons name="time-outline" size={iconSize.md} color={colors.primary} />
          <AppText variant="bodyStrong" style={styles.flex}>
            {hours}
          </AppText>
        </View>
      ) : null}
      {call || directions ? (
        <View style={styles.buttons}>
          {call ? (
            <Button label={t('hospital.call')} icon="call-outline" variant="secondary" style={button} onPress={() => open(call)} />
          ) : null}
          {directions ? (
            <Button
              label={t('hospital.directions')}
              icon="navigate-outline"
              variant="secondary"
              style={button}
              onPress={() => open(directions)}
            />
          ) : null}
        </View>
      ) : null}
      <Button label={t('home.book')} icon="calendar-outline" onPress={onBook} />
    </Card>
  );
}

const useStyles = createThemedStyles(({ spacing }) => ({
  flex: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  hours: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  button: { flexGrow: 1, flexBasis: '45%' },
  wideButton: { flexBasis: '100%' },
}));
