import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors } from '@/theme';
import type { MobileRole } from '@/types';

import { useSession } from './session';

/**
 * UI guard for a route group. The server enforces scoping; this only keeps the wrong role
 * from seeing the wrong screens.
 */
export function RequireRole({ role, children }: { role: MobileRole; children: ReactNode }) {
  const { status, user } = useSession();
  if (status === 'loading') {
    return (
      <View style={styles.center} accessibilityLabel="Loading">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (status !== 'signedIn' || !user) return <Redirect href="/sign-in" />;
  if (user.role !== role) return <Redirect href="/" />;
  return <>{children}</>;
}

/** Path to the home screen for a role. */
export function homeFor(role: string | undefined): '/home' | '/doctor/today' | '/sign-in' {
  if (role === 'PATIENT') return '/home';
  if (role === 'DOCTOR') return '/doctor/today';
  return '/sign-in';
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas },
});
