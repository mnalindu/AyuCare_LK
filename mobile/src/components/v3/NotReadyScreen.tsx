import { EmptyState, Screen } from '@/components';
import { t } from '@/i18n';

/** An honest page for a part of the app that is not built yet. Its own step replaces it. */
export function NotReadyScreen({ testID }: { testID: string }) {
  return (
    <Screen edges={['left', 'right']} testID={testID}>
      <EmptyState icon="construct-outline" title={t('feature.soonTitle')} body={t('feature.soonBody')} />
    </Screen>
  );
}
