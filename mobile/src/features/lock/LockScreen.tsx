import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, ConfirmSheet } from '@/components';
import { t } from '@/i18n';
import { useSession } from '@/session/session';
import { createThemedStyles, useTheme } from '@/theme';

import { confirmPhoneOwner, type DeviceAuthResult } from './deviceAuth';

const MESSAGES = { failed: 'lock.failed', lockout: 'lock.lockout', noScreenLock: 'lock.noScreenLock' } as const;

/** Shown instead of the app while it is locked. The only ways on are the phone's lock or signing out. */
export function LockScreen({ onUnlocked, paused }: { onUnlocked: () => void; paused: boolean }) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const { signOut } = useSession();
  const [problem, setProblem] = useState<Exclude<DeviceAuthResult, 'ok'> | null>(null);
  const [asking, setAsking] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const askedOnce = useRef(false);

  const ask = useCallback(async () => {
    setAsking(true);
    const result = await confirmPhoneOwner();
    setAsking(false);
    if (result === 'ok') onUnlocked();
    else setProblem(result);
  }, [onUnlocked]);

  useEffect(() => {
    if (paused || askedOnce.current) return;
    askedOnce.current = true;
    ask().catch(() => undefined);
  }, [paused, ask]);

  const onSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } catch {
      setProblem('failed');
    } finally {
      setSigningOut(false);
      setConfirmSignOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} testID="app-lock-screen">
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.icon}>
          <Ionicons name="lock-closed-outline" size={iconSize.xl} color={colors.primary} />
        </View>
        <AppText variant="title" align="center" accessibilityRole="header">
          {t('lock.title')}
        </AppText>
        <AppText variant="body" color="textMuted" align="center">
          {t('lock.body')}
        </AppText>
        {problem ? (
          <View accessibilityRole="alert" accessibilityLiveRegion="polite">
            <AppText variant="label" color="danger" align="center">
              {t(MESSAGES[problem])}
            </AppText>
          </View>
        ) : null}
        <View style={styles.actions}>
          <Button label={t('lock.unlock')} icon="finger-print-outline" onPress={ask} loading={asking} />
          <Button label={t('lock.signOut')} variant="outline" onPress={() => setConfirmSignOut(true)} />
        </View>
      </ScrollView>
      <ConfirmSheet
        visible={confirmSignOut}
        title={t('lock.signOutConfirmTitle')}
        body={t('lock.signOutConfirmBody')}
        confirmLabel={t('auth.signOut')}
        destructive
        loading={signingOut}
        onConfirm={onSignOut}
        onCancel={() => setConfirmSignOut(false)}
      />
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(({ colors, spacing, radius, touch }) => ({
  root: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl, gap: spacing.md },
  icon: {
    width: touch.minSize + spacing.xl,
    height: touch.minSize + spacing.xl,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.md },
}));
