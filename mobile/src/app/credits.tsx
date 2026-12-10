import Ionicons from '@expo/vector-icons/Ionicons';
import * as WebBrowser from 'expo-web-browser';
import { useCallback } from 'react';
import { View } from 'react-native';

import { AppText, Card, Divider, ListRow, Screen, useToast } from '@/components';
import { LICENSE_URLS, credits, type MediaLicense } from '@/config/credits';
import { t } from '@/i18n';
import { formatDate } from '@/lib/datetime';
import { createThemedStyles, useTheme } from '@/theme';

/** Lists every bundled photo and video with its author, license and a link to the source page. */
export default function CreditsScreen() {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const toast = useToast();

  const open = useCallback(
    async (url: string) => {
      try {
        await WebBrowser.openBrowserAsync(url);
      } catch {
        toast.show(t('credits.openError'), 'error');
      }
    },
    [toast],
  );

  const licenses = Object.keys(LICENSE_URLS) as MediaLicense[];

  return (
    <Screen edges={['left', 'right', 'bottom']} testID="credits-screen">
      <AppText variant="body" color="textMuted">
        {t('credits.intro')}
      </AppText>

      <Card style={styles.list}>
        {credits.map((c, i) => (
          <View key={c.file}>
            {i > 0 ? <Divider /> : null}
            <ListRow
              testID={`credit-${c.file}`}
              title={c.subject}
              subtitle={t('credits.by', { author: c.author })}
              meta={t('credits.meta', { license: c.license, date: formatDate(c.downloaded) })}
              accessibilityLabel={t('credits.open', { subject: c.subject, author: c.author })}
              right={<Ionicons name="open-outline" size={iconSize.sm} color={colors.textMuted} />}
              chevron={false}
              onPress={() => void open(c.sourceUrl)}
            />
          </View>
        ))}
      </Card>

      <Card style={styles.list}>
        {licenses.map((license, i) => (
          <View key={license}>
            {i > 0 ? <Divider /> : null}
            <ListRow
              title={license}
              accessibilityLabel={t('credits.openLicense', { license })}
              right={<Ionicons name="open-outline" size={iconSize.sm} color={colors.textMuted} />}
              chevron={false}
              onPress={() => void open(LICENSE_URLS[license])}
            />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const useStyles = createThemedStyles(({ spacing }) => ({
  list: { paddingVertical: spacing.xs },
}));
