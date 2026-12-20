import { EmptyState } from '@/components';
import { t } from '@/i18n';

/**
 * Offline and nothing saved: without this a page would show its loading state for ever.
 * Queries wait by themselves and load when the phone is online again.
 */
export function NothingSaved() {
  return <EmptyState icon="cloud-offline-outline" title={t('offline.nothingTitle')} body={t('offline.nothingBody')} />;
}

/** True when a query waits for the internet and has nothing to show. */
export function isWaitingOffline(query: { data: unknown; fetchStatus: string }): boolean {
  return query.data === undefined && query.fetchStatus === 'paused';
}
