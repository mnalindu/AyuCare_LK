import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { activeDevOverride } from '@/api/client';
import { AnimatedPressable, AppText, Badge } from '@/components';
import { t } from '@/i18n';
import { createThemedStyles, useTheme } from '@/theme';
import type { Branch, HospitalChain } from '@/types';

import { useBranchLabel } from './hooks';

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
  /** Show the branch's services as chips (branch picker). */
  showServices?: boolean;
};

/** Small, non-interactive chips listing a branch's services. */
export function ServiceChips({ services }: { services: string[] }) {
  const styles = useStyles();
  if (services.length === 0) return null;
  return (
    <View style={styles.chips}>
      {services.map((s) => (
        <View key={s} style={styles.serviceChip}>
          <AppText variant="small" color="textMuted" numberOfLines={1}>
            {s}
          </AppText>
        </View>
      ))}
    </View>
  );
}

/** Branch row: name, city, Sample tag, check when selected. 48 dp+ target. */
export function BranchRow({ branch, chainName, selected, onPress, showServices = false }: BranchRowProps) {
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
        {selected && showServices ? (
          <AppText variant="small" color="primary">
            {t('branch.lastChoice')}
          </AppText>
        ) : null}
        {showServices ? <ServiceChips services={branch.services} /> : null}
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

/** Selected hospital chip for signed-in screens (patient Home, doctor Today). Opens the picker. */
export function BranchChip({ onPress }: { onPress: () => void }) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const label = useBranchLabel();
  if (!label.full) return null;
  const text = label.isSample ? `${label.full} · ${t('landing.sample')}` : label.full;
  return (
    <AnimatedPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('branch.changeLabel', { name: text })}
      style={styles.branchChip}
      testID="branch-name-chip"
    >
      <Ionicons name="business-outline" size={iconSize.sm} color={colors.primary} />
      <AppText variant="label" color="primary" numberOfLines={1} style={styles.flexShrink}>
        {text}
      </AppText>
      <Ionicons name="swap-horizontal" size={iconSize.sm} color={colors.primary} />
    </AnimatedPressable>
  );
}

/** Profile -> About lines: the selected hospital and, in development, the API URL override. */
export function BranchAboutNote() {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const label = useBranchLabel();
  const override = activeDevOverride();
  return (
    <View style={styles.about}>
      {label.full ? (
        <View style={styles.aboutRow}>
          <Ionicons name="business-outline" size={iconSize.sm} color={colors.textMuted} />
          <AppText variant="caption" color="textMuted" style={styles.flexShrink}>
            {t('about.hospital', { name: label.full })}
          </AppText>
        </View>
      ) : null}
      {override ? (
        <View style={styles.aboutRow} testID="dev-override-note">
          <Ionicons name="construct-outline" size={iconSize.sm} color={colors.textMuted} />
          <AppText variant="caption" color="textMuted" style={styles.flexShrink}>
            {t('about.devOverride', { url: override })}
          </AppText>
        </View>
      ) : null}
    </View>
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
  flexShrink: { flexShrink: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  serviceChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  branchChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    maxWidth: '100%',
    minHeight: touch.minSize,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  about: { gap: spacing.xs },
  aboutRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
}));
