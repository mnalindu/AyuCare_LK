import { View } from 'react-native';

import { Card, Divider, SectionHeader, useToast } from '@/components';
import { SwitchRow } from '@/components/v3/SwitchRow';
import { t } from '@/i18n';
import { createThemedStyles } from '@/theme';

import { saveScreenPrivacy, useLockSettings } from './store';
import { useAppLockSwitch } from './useAppLockSwitch';

/** Profile: app lock and hiding private screens. */
export function PrivacySection() {
  const styles = useStyles();
  const toast = useToast();
  const { appLock, screenPrivacy, ready } = useLockSettings();
  const { busy, change } = useAppLockSwitch();
  const onScreenPrivacy = (on: boolean) => {
    saveScreenPrivacy(on).catch(() => toast.show(t('screenPrivacy.notSaved'), 'error'));
  };
  return (
    <View style={styles.group} testID="profile-security">
      <SectionHeader title={t('lock.sectionTitle')} />
      <Card style={styles.card}>
        <SwitchRow
          title={t('lock.settingTitle')}
          hint={t('lock.settingHint')}
          value={appLock}
          onValueChange={change}
          disabled={!ready || busy}
          testID="app-lock-switch"
        />
        <Divider />
        <SwitchRow
          title={t('screenPrivacy.title')}
          hint={t('screenPrivacy.hint')}
          value={screenPrivacy}
          onValueChange={onScreenPrivacy}
          disabled={!ready}
          testID="screen-privacy-switch"
        />
      </Card>
    </View>
  );
}

const useStyles = createThemedStyles(({ spacing }) => ({
  group: { gap: spacing.sm },
  card: { padding: 0, gap: 0, overflow: 'hidden' },
}));
