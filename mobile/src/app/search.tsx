import { EmptyState, Screen, SearchField } from '@/components';
import { t } from '@/i18n';

/** Placeholder until the Search screen (V6) replaces this route. */
export default function SearchScreen() {
  return (
    <Screen edges={['left', 'right', 'bottom']} testID="search-screen">
      <SearchField placeholder={t('landing.searchPlaceholder')} editable={false} />
      <EmptyState icon="search" title={t('search.comingTitle')} body={t('search.comingBody')} />
    </Screen>
  );
}
