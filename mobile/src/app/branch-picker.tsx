import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInLeft, FadeInRight, useReducedMotion } from 'react-native-reanimated';

import { searchBranches } from '@/api/directory';
import { errorMessage } from '@/api/errors';
import {
  AppText,
  Button,
  ConfirmSheet,
  EmptyState,
  ErrorState,
  GlassHeader,
  IconButton,
  OfflineBanner,
  SearchField,
  SkeletonList,
  useToast,
} from '@/components';
import { BranchRow, ChainCard } from '@/features/directory/components';
import { useDirectory } from '@/features/directory/hooks';
import { t } from '@/i18n';
import { goBackOrHome, useHardwareBackOrHome } from '@/lib/navigation/goBackOrHome';
import { selectBranch, useBranch } from '@/session/branch';
import { useSession } from '@/session/session';
import { createThemedStyles, useTheme } from '@/theme';
import type { Branch } from '@/types';

/**
 * Full-screen hospital picker: glass header with search, step 1 chain cards, step 2 branch list
 * (city and services). Opens at the last chosen chain. Switching while signed in confirms first:
 * sign out, clear caches, select the new branch, then sign in to it.
 */
export default function BranchPickerScreen() {
  const styles = useStyles();
  const { motion } = useTheme();
  const reduce = useReducedMotion();
  const toast = useToast();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { branch: selected } = useBranch();
  useHardwareBackOrHome();
  const { status, switchBranch } = useSession();
  const directory = useDirectory();
  // undefined = not navigated yet: open at the last chosen branch's chain (remembers the last choice).
  const [pickedChainId, setChainId] = useState<string | null | undefined>(undefined);
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<Branch | null>(null);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const chainId = pickedChainId === undefined ? (selected?.chainId ?? null) : pickedChainId;

  const data = directory.data;
  const chain = data?.chains.find((c) => c.id === chainId) ?? null;
  const branches = chain && data ? data.branches.filter((b) => b.chainId === chain.id) : [];
  const results = useMemo(() => (data ? searchBranches(data, query) : []), [data, query]);
  const searching = query.trim().length > 0;
  const signedIn = status === 'signedIn';

  const duration = motion.duration.base;
  const enter = reduce
    ? FadeIn.duration(motion.duration.fast)
    : direction === 'forward'
      ? FadeInRight.duration(duration)
      : FadeInLeft.duration(duration);

  const leave = () => {
    if (next === 'sign-in') router.replace('/sign-in');
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const onPick = async (b: Branch) => {
    if (saving) return;
    if (signedIn && selected && selected.id !== b.id) {
      setPendingSwitch(b);
      return;
    }
    if (signedIn && selected?.id === b.id) {
      leave();
      return;
    }
    setSaving(true);
    try {
      await selectBranch(b);
      leave();
    } finally {
      setSaving(false);
    }
  };

  const onConfirmSwitch = async () => {
    if (!pendingSwitch) return;
    setSaving(true);
    try {
      await switchBranch(pendingSwitch);
      toast.show(t('branch.switchedToast', { name: pendingSwitch.name }), 'success');
      setPendingSwitch(null);
      router.replace('/sign-in');
    } catch (error) {
      toast.show(errorMessage(error), 'error');
    } finally {
      setSaving(false);
    }
  };

  const openChain = (id: string | null) => {
    setDirection(id ? 'forward' : 'back');
    setChainId(id);
  };

  const chainName = (b: Branch) => data?.chains.find((c) => c.id === b.chainId)?.name ?? '';

  let body;
  if (directory.isPending) {
    body = <SkeletonList count={2} />;
  } else if (directory.error && !data) {
    body = <ErrorState error={directory.error} onRetry={() => directory.refetch()} retrying={directory.isFetching} />;
  } else if (!data || data.chains.length === 0) {
    body = <EmptyState icon="business-outline" title={t('landing.hospitals.emptyTitle')} body={t('landing.hospitals.emptyBody')} />;
  } else if (searching) {
    body =
      results.length === 0 ? (
        <EmptyState icon="search-outline" title={t('branch.noMatchTitle')} body={t('branch.noMatchBody')} />
      ) : (
        <Animated.View key="results" entering={FadeIn.duration(motion.duration.fast)} style={styles.list} accessibilityRole="radiogroup">
          {results.map((b) => (
            <BranchRow key={b.id} branch={b} chainName={chainName(b)} selected={selected?.id === b.id} onPress={() => onPick(b)} showServices />
          ))}
        </Animated.View>
      );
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
            onPress={() => openChain(c.id)}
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
            <BranchRow key={b.id} branch={b} chainName={chain.name} selected={selected?.id === b.id} onPress={() => onPick(b)} showServices />
          ))}
        </View>
        <Button label={t('branch.changeChain')} onPress={() => openChain(null)} variant="ghost" icon="arrow-back" block={false} testID="change-chain" />
      </Animated.View>
    );
  }

  return (
    <View style={styles.root} testID="branch-picker">
      <GlassHeader
        title={t('branch.title')}
        left={
          <IconButton icon="arrow-back" accessibilityLabel={t('common.back')} onPress={goBackOrHome} testID="picker-back" />
        }
      >
        <SearchField
          glass
          value={query}
          onChangeText={setQuery}
          placeholder={t('branch.searchPlaceholder')}
          accessibilityLabel={t('branch.searchLabel')}
          autoCorrect={false}
          returnKeyType="search"
          testID="branch-search"
        />
      </GlassHeader>
      <OfflineBanner />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {body}
      </ScrollView>
      <ConfirmSheet
        visible={pendingSwitch !== null}
        title={t('branch.switchTitle')}
        body={
          pendingSwitch && selected ? t('branch.switchBody', { branch: selected.name, next: pendingSwitch.name }) : undefined
        }
        confirmLabel={t('branch.switchConfirm')}
        destructive
        loading={saving}
        onConfirm={onConfirmSwitch}
        onCancel={() => setPendingSwitch(null)}
      />
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, spacing }) => ({
  root: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  list: { gap: spacing.md },
}));
