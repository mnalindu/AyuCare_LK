import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { AppText, Button, EmptyState, ErrorState, Screen, SkeletonList } from '@/components';
import { BranchRow, ChainCard } from '@/features/directory/components';
import { useDirectory } from '@/features/directory/hooks';
import { t } from '@/i18n';
import { selectBranch, useBranch } from '@/session/branch';
import { createThemedStyles, useTheme } from '@/theme';
import type { Branch } from '@/types';

/** Two-step hospital picker: chain, then branch. Basic version; V5 refines it. */
export default function BranchPickerScreen() {
  const styles = useStyles();
  const { motion } = useTheme();
  const reduce = useReducedMotion();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { branch: selected } = useBranch();
  const directory = useDirectory();
  const [chainId, setChainId] = useState<string | null>(selected?.chainId ?? null);
  const [saving, setSaving] = useState(false);

  const data = directory.data;
  const chain = data?.chains.find((c) => c.id === chainId) ?? null;
  const branches = chain && data ? data.branches.filter((b) => b.chainId === chain.id) : [];
  const enter = reduce ? undefined : FadeIn.duration(motion.duration.base);

  const onPick = async (b: Branch) => {
    if (saving) return;
    setSaving(true);
    try {
      await selectBranch(b);
      if (next === 'sign-in') router.replace('/sign-in');
      else if (router.canGoBack()) router.back();
      else router.replace('/');
    } finally {
      setSaving(false);
    }
  };

  let body;
  if (directory.isPending) {
    body = <SkeletonList count={2} />;
  } else if (directory.error && !data) {
    body = <ErrorState error={directory.error} onRetry={() => directory.refetch()} retrying={directory.isFetching} />;
  } else if (!data || data.chains.length === 0) {
    body = <EmptyState icon="business-outline" title={t('landing.hospitals.emptyTitle')} body={t('landing.hospitals.emptyBody')} />;
  } else if (!chain) {
    body = (
      <Animated.View key="chains" entering={enter} style={styles.list}>
        <AppText variant="h2" accessibilityRole="header">
          {t('branch.step1')}
        </AppText>
        {data.chains.map((c) => (
          <ChainCard
            key={c.id}
            wide
            chain={c}
            branchCount={data.branches.filter((b) => b.chainId === c.id).length}
            expanded={false}
            containsSelected={selected?.chainId === c.id}
            onPress={() => setChainId(c.id)}
          />
        ))}
      </Animated.View>
    );
  } else {
    body = (
      <Animated.View key={`branches-${chain.id}`} entering={enter} style={styles.list}>
        <View>
          <AppText variant="h2" accessibilityRole="header">
            {t('branch.step2')}
          </AppText>
          <AppText variant="body" color="textMuted">
            {t('branch.step2Subtitle', { chain: chain.name })}
          </AppText>
        </View>
        <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel={chain.name}>
          {branches.map((b) => (
            <BranchRow key={b.id} branch={b} chainName={chain.name} selected={selected?.id === b.id} onPress={() => onPick(b)} />
          ))}
        </View>
        <Button label={t('branch.changeChain')} onPress={() => setChainId(null)} variant="ghost" icon="arrow-back" block={false} testID="change-chain" />
      </Animated.View>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} refreshing={directory.isRefetching} onRefresh={() => directory.refetch()} testID="branch-picker">
      {body}
    </Screen>
  );
}

const useStyles = createThemedStyles(({ spacing }) => ({
  list: { gap: spacing.md },
}));
