import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { AppText, Card } from '@/components';
import { t } from '@/i18n';
import { createThemedStyles, useTheme } from '@/theme';
import type { Allergy } from '@/types';

const line = (a: Allergy): string =>
  [a.substance, a.severity ? `(${t(`health.severity.${a.severity}`)})` : null, a.reaction ? `- ${a.reaction}` : null]
    .filter(Boolean)
    .join(' ');

/** Always first on the Health tab. An empty list says "not recorded", never that there are no allergies. */
export function AllergyCard({ allergies }: { allergies: Allergy[] }) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const some = allergies.length > 0;
  return (
    <Card style={some ? styles.alert : undefined} testID="health-allergies">
      <View style={styles.row} accessible>
        <Ionicons
          name={some ? 'warning-outline' : 'information-circle-outline'}
          size={iconSize.lg}
          color={some ? colors.danger : colors.textMuted}
        />
        <View style={styles.text}>
          <AppText variant="bodyStrong" color={some ? 'danger' : 'textStrong'}>
            {some ? t('health.allergies') : t('health.allergiesNone')}
          </AppText>
          {some ? (
            allergies.map((a) => (
              <AppText key={a.id} variant="body">
                {line(a)}
              </AppText>
            ))
          ) : (
            <AppText variant="caption" color="textMuted">
              {t('health.allergiesNoneBody')}
            </AppText>
          )}
        </View>
      </View>
    </Card>
  );
}

const useStyles = createThemedStyles(({ colors, spacing }) => ({
  alert: { backgroundColor: colors.dangerBg, borderColor: colors.danger },
  row: { flexDirection: 'row', gap: spacing.md },
  text: { flex: 1, gap: spacing.xxs },
}));
