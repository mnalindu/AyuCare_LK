import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/api/errors';
import {
  AppText,
  Badge,
  Button,
  Card,
  ConfirmSheet,
  Divider,
  ListRow,
  SampleDataNote,
  SectionHeader,
  SegmentedControl,
  themeModeLabel,
  useToast,
  type IconName,
} from '@/components';
import { APP_VERSION } from '@/config';
import { BranchAboutNote } from '@/features/directory/components';
import { useBranchLabel } from '@/features/directory/hooks';
import { t } from '@/i18n';
import { useSession } from '@/session/session';
import { createThemedStyles, THEME_MODES, useTheme } from '@/theme';

function RowIcon({ icon }: { icon: IconName }) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  return (
    <View style={styles.icon}>
      <Ionicons name={icon} size={iconSize.md} color={colors.primary} />
    </View>
  );
}

/** Settings: Appearance (System / Light / Dark), Hospital (current + Switch), Change password, Notifications (coming soon). */
export function SettingsSection() {
  const styles = useStyles();
  const { mode, setMode } = useTheme();
  const branch = useBranchLabel();
  return (
    <View style={styles.group} testID="profile-settings">
      <SectionHeader title={t('profile.settings')} />
      <Card style={styles.card}>
        <View style={styles.block}>
          <View style={styles.inline}>
            <RowIcon icon="contrast-outline" />
            <AppText variant="bodyStrong">{t('profile.appearance')}</AppText>
          </View>
          <SegmentedControl
            accessibilityLabel={t('profile.appearance')}
            value={mode}
            onChange={setMode}
            options={THEME_MODES.map((m) => ({ value: m, label: themeModeLabel(m) }))}
          />
        </View>
        <Divider />
        <View style={styles.block}>
          <View style={styles.inline}>
            <RowIcon icon="business-outline" />
            <View style={styles.flex}>
              <AppText variant="bodyStrong">{t('profile.hospital')}</AppText>
              <AppText variant="caption" color="textMuted" numberOfLines={2} testID="profile-current-hospital">
                {branch.full ?? t('profile.noHospital')}
              </AppText>
            </View>
          </View>
        </View>
        <ListRow title={t('account.switchHospital')} onPress={() => router.push('/branch-picker')} testID="profile-switch-hospital" />
        <Divider />
        <ListRow title={t('password.changeTitle')} onPress={() => router.push('/change-password')} />
        <Divider />
        <View style={[styles.block, styles.inline]} accessible accessibilityLabel={`${t('profile.notifications')}, ${t('profile.comingSoon')}`}>
          <RowIcon icon="notifications-outline" />
          <AppText variant="bodyStrong" style={styles.flex}>
            {t('profile.notifications')}
          </AppText>
          <Badge label={t('profile.comingSoon')} tone="neutral" />
        </View>
      </Card>
    </View>
  );
}

/** About this app: version, sample-data line (mock mode only), hospital note, credits, privacy. */
export function AboutSection() {
  const styles = useStyles();
  return (
    <View style={styles.group} testID="profile-about">
      <SectionHeader title={t('profile.aboutApp')} />
      <Card style={styles.card}>
        <View style={[styles.block, styles.inline]} accessible accessibilityLabel={t('common.version', { version: APP_VERSION })}>
          <RowIcon icon="information-circle-outline" />
          <AppText variant="bodyStrong" style={styles.flex}>
            {t('profile.version')}
          </AppText>
          <AppText variant="label" color="textMuted" tabular>
            {APP_VERSION}
          </AppText>
        </View>
        <SampleDataNote />
        <BranchAboutNote />
        <Divider />
        <ListRow title={t('profile.credits')} onPress={() => router.push('/credits')} testID="profile-credits" />
        <Divider />
        <ListRow title={t('profile.privacy')} onPress={() => router.push('/privacy')} testID="profile-privacy" />
      </Card>
    </View>
  );
}

/** Sign out button with a confirmation sheet. */
export function SignOutSection() {
  const { signOut } = useSession();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const onSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      setConfirm(false);
    } catch (error) {
      toast.show(errorMessage(error), 'error');
    } finally {
      setSigningOut(false);
    }
  };
  return (
    <>
      <Button label={t('auth.signOut')} variant="outline" icon="log-out-outline" onPress={() => setConfirm(true)} testID="profile-sign-out" />
      <ConfirmSheet
        visible={confirm}
        title={t('auth.signOutConfirmTitle')}
        body={t('auth.signOutConfirmBody')}
        confirmLabel={t('auth.signOut')}
        destructive
        loading={signingOut}
        onConfirm={onSignOut}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}

const useStyles = createThemedStyles(({ colors, spacing, radius, touch }) => ({
  group: { gap: spacing.sm },
  card: { padding: 0, gap: 0, overflow: 'hidden' },
  block: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md, minHeight: touch.minSize },
  inline: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  icon: {
    width: touch.minSize - spacing.md,
    height: touch.minSize - spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
