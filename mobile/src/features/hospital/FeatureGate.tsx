import type { ReactNode } from 'react';
import { View } from 'react-native';

import { EmptyState, ErrorState, Screen, SkeletonList } from '@/components';
import { isWaitingOffline, NothingSaved } from '@/components/v3/NothingSaved';
import { t } from '@/i18n';
import { goBackOrHome } from '@/lib/navigation/goBackOrHome';
import type { BranchFeature } from '@/types';

import { useBranchInfo } from './hooks';

/**
 * Around every page of a feature that a branch can switch off. The server refuses it as well;
 * this keeps the page from opening through a notification, a link or Ayu.
 */
export function FeatureGate({ feature, children }: { feature: BranchFeature; children: ReactNode }) {
  const info = useBranchInfo();
  if (info.data?.features[feature]) return <>{children}</>;
  return (
    <Screen edges={['left', 'right']}>
      {info.data ? (
        <View testID="feature-off">
          <EmptyState
            icon="information-circle-outline"
            title={t('feature.offTitle')}
            body={t('feature.offBody')}
            actionLabel={t('common.back')}
            onAction={goBackOrHome}
          />
        </View>
      ) : info.isError ? (
        <ErrorState error={info.error} onRetry={() => info.refetch()} retrying={info.isRefetching} />
      ) : isWaitingOffline(info) ? (
        <NothingSaved />
      ) : (
        <SkeletonList count={2} />
      )}
    </Screen>
  );
}
