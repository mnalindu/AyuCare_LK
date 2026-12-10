import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { LandingScreen } from '@/features/landing/LandingScreen';
import { homeFor } from '@/session/guards';
import { useSession } from '@/session/session';
import { createThemedStyles, useTheme } from '@/theme';

/** Entry: signed-in users go to their home; signed-out users see the public landing page. */
export default function Index() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { status, user } = useSession();
  if (status === 'loading') {
    return (
      <View style={styles.center} accessibilityLabel="Loading">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (status === 'signedIn' && user) return <Redirect href={homeFor(user.role)} />;
  return <LandingScreen />;
}

const useStyles = createThemedStyles(({ colors }) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas },
}));
