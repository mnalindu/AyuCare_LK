import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { AnimatedPressable, AppText, Badge } from '@/components';
import { t } from '@/i18n';
import { createThemedStyles, useTheme } from '@/theme';
import type { Branch, HospitalChain } from '@/types';

/** Small tag on every sample (not confirmed) hospital entry. */
export function SampleBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return <Badge label={t('landing.sample')} tone="neutral" />;
}

export type ChainCardProps = {
  chain: HospitalChain;
  branchCount: number;
  expanded: boolean;
  containsSelected: boolean;
  onPress: () => void;
  wide?: boolean;
};

/** Hospital chain card: name, branch count, Sample tag, check when the selected branch is in it. */
export function ChainCard({ chain, branchCount, expanded, containsSelected, onPress, wide = false }: ChainCardProps) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const count = branchCount === 1 ? t('landing.hospitals.oneBranch') : t('landing.hospitals.branches', { count: branchCount });
  return (
    <AnimatedPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[chain.name, count, chain.isSample ? t('landing.sample') : null].filter(Boolean).join(', ')}
      accessibilityState={{ expanded, selected: containsSelected }}
      style={[styles.chain, wide ? styles.chainWide : null, expanded ? styles.chainActive : null]}
      testID={`chain-${chain.id}`}
    >
      <View style={styles.chainTop}>
        <View style={styles.iconWrap}>
          <Ionicons name="business-outline" size={iconSize.lg} color={colors.primary} />
        </View>
        {containsSelected ? <Ionicons name="checkmark-circle" size={iconSize.lg} color={colors.primary} /> : null}
      </View>
      <AppText variant="h3" numberOfLines={2}>
        {chain.name}
      </AppText>
      <AppText variant="caption" color="textMuted">
        {count}
      </AppText>
      <SampleBadge show={chain.isSample} />
    </AnimatedPressable>
  );
}

export type BranchRowProps = {
  branch: Branch;
  chainName: string;
  selected: boolean;
  onPress: () => void;
};

/** Branch row: name, city, Sample tag, check when selected. 48 dp+ target. */
export function BranchRow({ branch, chainName, selected, onPress }: BranchRowProps) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  return (
    <AnimatedPressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={[t('landing.hospitals.selectBranch', { branch: branch.name, chain: chainName }), branch.city, branch.isSample ? t('landing.sample') : null]
        .filter(Boolean)
        .join(', ')}
      accessibilityState={{ selected, checked: selected }}
      style={[styles.branch, selected ? styles.branchSelected : null]}
      testID={`branch-${branch.id}`}
    >
      <Ionicons name="location-outline" size={iconSize.md} color={colors.primary} />
      <View style={styles.flex}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {branch.name}
        </AppText>
        {branch.city ? (
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {branch.city}
          </AppText>
        ) : null}
      </View>
      <SampleBadge show={branch.isSample} />
      <Ionicons
        name={selected ? 'checkmark-circle' : 'ellipse-outline'}
        size={iconSize.lg}
        color={selected ? colors.primary : colors.borderStrong}
      />
    </AnimatedPressable>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, elevation, touch }) => ({
  chain: {
    width: 200,
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...elevation.level1,
  },
  chainWide: { width: '100%' },
  chainActive: { borderColor: colors.primary },
  chainTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  branch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.minSize + 8,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  branchSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  flex: { flex: 1 },
}));
