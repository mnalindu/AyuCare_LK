import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { homeFor } from '@/session/guards';
import { useSession } from '@/session/session';
import { colors } from '@/theme';

/** Entry: route by session status and role. */
export default function Index() {
  const { status, user } = useSession();
  if (status === 'loading') {
    return (
      <View style={styles.center} accessibilityLabel="Loading">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (status === 'signedIn' && user) return <Redirect href={homeFor(user.role)} />;
  return <Redirect href="/sign-in" />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas },
});
