import { AppText, Badge, Card, Screen } from '@/components';
import { t } from '@/i18n';

/** Placeholder until the clinic supplies the final privacy notice text. */
export default function PrivacyScreen() {
  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <Card>
        <Badge tone="warning" label={t('privacy.placeholder')} />
        <AppText variant="body">{t('privacy.body')}</AppText>
      </Card>
    </Screen>
  );
}
