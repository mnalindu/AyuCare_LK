import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable, AppText, AvatarButton, ConfirmSheet, themeModeLabel, useToast, type IconName } from '@/components';
import { errorMessage } from '@/api/errors';
import { t } from '@/i18n';
import { getSelectedBranch } from '@/session/branch';
import { useSession } from '@/session/session';
import { createThemedStyles, nextThemeMode, useTheme } from '@/theme';

/** Where the avatar goes when signed out: sign-in, or the hospital picker first when none is chosen. */
export function goToSignIn(): void {
  if (getSelectedBranch()) router.push('/sign-in');
  else router.push({ pathname: '/branch-picker', params: { next: 'sign-in' } });
}

function profilePath(role: string | undefined): '/profile' | '/doctor/profile' {
  return role === 'DOCTOR' ? '/doctor/profile' : '/profile';
}

function MenuItem({ icon, label, detail, onPress, testID }: { icon: IconName; label: string; detail?: string; onPress: () => void; testID: string }) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  return (
    <AnimatedPressable
      onPress={onPress}
      accessibilityRole="menuitem"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      style={styles.item}
      testID={testID}
    >
      <Ionicons name={icon} size={iconSize.md} color={colors.primary} />
      <AppText variant="bodyStrong" style={styles.flex}>
        {label}
      </AppText>
      {detail ? (
        <AppText variant="caption" color="textMuted">
          {detail}
        </AppText>
      ) : null}
    </AnimatedPressable>
  );
}

/**
 * Header avatar. Signed out: opens sign-in (picker first without a hospital).
 * Signed in: account menu with My account, Switch hospital, Theme and Sign out (confirmed).
 */
export function AccountMenuButton() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { mode, setMode } = useTheme();
  const { status, user, signOut } = useSession();
  const [open, setOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const signedIn = status === 'signedIn' && user !== null;

  const onAvatar = () => {
    if (signedIn) setOpen(true);
    else goToSignIn();
  };

  const go = (action: () => void) => {
    setOpen(false);
    action();
  };

  const onSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      setConfirmSignOut(false);
    } catch (error) {
      toast.show(errorMessage(error), 'error');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <>
      <AvatarButton name={signedIn ? user.fullName : null} onPress={onAvatar} testID="account-avatar" />
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <View style={styles.root}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel={t('account.close')} />
          <View
            style={[styles.menu, { marginTop: insets.top + 56 }]}
            accessibilityViewIsModal
            accessibilityRole="menu"
            accessibilityLabel={t('account.menuTitle')}
            testID="account-menu"
          >
            {user ? (
              <AppText variant="label" color="textMuted" numberOfLines={1} style={styles.name}>
                {user.fullName}
              </AppText>
            ) : null}
            <MenuItem icon="person-circle-outline" label={t('account.myAccount')} onPress={() => go(() => router.push(profilePath(user?.role)))} testID="menu-my-account" />
            <MenuItem icon="swap-horizontal" label={t('account.switchHospital')} onPress={() => go(() => router.push('/branch-picker'))} testID="menu-switch-hospital" />
            <MenuItem
              icon="contrast-outline"
              label={t('account.theme')}
              detail={themeModeLabel(mode)}
              onPress={() => setMode(nextThemeMode(mode))}
              testID="menu-theme"
            />
            <MenuItem icon="log-out-outline" label={t('account.signOut')} onPress={() => go(() => setConfirmSignOut(true))} testID="menu-sign-out" />
          </View>
        </View>
      </Modal>
      <ConfirmSheet
        visible={confirmSignOut}
        title={t('auth.signOutConfirmTitle')}
        body={t('auth.signOutConfirmBody')}
        confirmLabel={t('auth.signOut')}
        destructive
        loading={signingOut}
        onConfirm={onSignOut}
        onCancel={() => setConfirmSignOut(false)}
      />
    </>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, elevation, touch }) => ({
  root: { flex: 1, alignItems: 'flex-end', paddingHorizontal: spacing.lg },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  menu: {
    minWidth: 240,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...elevation.level3,
  },
  name: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.minSize, paddingHorizontal: spacing.lg },
  flex: { flex: 1 },
}));
