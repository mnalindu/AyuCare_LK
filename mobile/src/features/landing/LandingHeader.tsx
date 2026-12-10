import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentRef, RefObject } from 'react';
import { View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { AnimatedPressable, AppText, AvatarButton, AyuCareLogo, GlassHeader, IconButton, SearchField, ThemeToggle } from '@/components';
import { t } from '@/i18n';
import { createThemedStyles, useTheme } from '@/theme';

const SEARCH_ROW = 48;

export type LandingHeaderProps = {
  /** 0 = transparent over the hero, 1 = frosted glass (UI thread). */
  progress: SharedValue<number>;
  /** Crossed the glass threshold (changes text colors; updated once per crossing, not per frame). */
  solid: boolean;
  branchName: string | null;
  /** Selected branch is sample configuration: the chip says so. */
  branchIsSample?: boolean;
  userName: string | null;
  onBranch: () => void;
  onSearch: () => void;
  onAvatar: () => void;
  blurTarget?: RefObject<ComponentRef<typeof View> | null>;
};

/** Landing top bar: logo, branch chip, search, theme toggle and account button. */
export function LandingHeader({ progress, solid, branchName, branchIsSample = false, userName, onBranch, onSearch, onAvatar, blurTarget }: LandingHeaderProps) {
  const styles = useStyles();
  const { colors, iconSize, motion } = useTheme();
  const onHero = !solid;
  const textColor = onHero ? 'onImage' : 'textStrong';

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(progress.get(), [0, 1], [1, motion.header.logoScale], Extrapolation.CLAMP) }],
  }));
  const searchRowStyle = useAnimatedStyle(() => ({
    height: interpolate(progress.get(), [0, 1], [SEARCH_ROW, 0], Extrapolation.CLAMP),
    opacity: interpolate(progress.get(), [0, 0.6], [1, 0], Extrapolation.CLAMP),
  }));
  const searchIconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.4, 1], [0, 1], Extrapolation.CLAMP),
  }));

  const branchLabel = branchName ? (branchIsSample ? `${branchName} · ${t('landing.sample')}` : branchName) : t('landing.chooseHospital');

  return (
    <GlassHeader
      floating
      progress={progress}
      blurTarget={blurTarget}
      testID="landing-header"
      left={
        <View style={styles.brand}>
          <Animated.View style={logoStyle}>
            <AyuCareLogo variant="mark" size={32} />
          </Animated.View>
          <View style={styles.brandText}>
            <AppText variant="h3" color={textColor} numberOfLines={1} accessibilityRole="header">
              {t('app.name')}
            </AppText>
            <AnimatedPressable
              onPress={onBranch}
              accessibilityRole="button"
              accessibilityLabel={branchName ? t('landing.branchChip', { name: branchLabel }) : t('landing.chooseHospital')}
              style={[styles.chip, onHero ? styles.chipOnHero : null]}
              hitSlop={{ top: 8, bottom: 8 }}
              testID="branch-chip"
            >
              <Ionicons name="business-outline" size={iconSize.sm} color={onHero ? colors.onImage : colors.primary} />
              <AppText variant="small" color={onHero ? 'onImage' : 'primary'} numberOfLines={1} style={styles.chipText}>
                {branchLabel}
              </AppText>
              <Ionicons name="chevron-down" size={iconSize.sm} color={onHero ? colors.onImage : colors.primary} />
            </AnimatedPressable>
          </View>
        </View>
      }
      right={
        <>
          <Animated.View style={searchIconStyle} pointerEvents={solid ? 'auto' : 'none'} accessibilityElementsHidden={!solid} importantForAccessibility={solid ? 'auto' : 'no-hide-descendants'}>
            <IconButton icon="search" accessibilityLabel={t('a11y.search')} onPress={onSearch} testID="header-search-icon" />
          </Animated.View>
          <ThemeToggle variant={onHero ? 'onImage' : 'plain'} />
          <AvatarButton name={userName} onPress={onAvatar} />
        </>
      }
    >
      <Animated.View style={[styles.searchRow, searchRowStyle]} pointerEvents={solid ? 'none' : 'auto'} accessibilityElementsHidden={solid} importantForAccessibility={solid ? 'no-hide-descendants' : 'auto'}>
        <SearchField glass placeholder={t('landing.searchPlaceholder')} onPress={onSearch} testID="landing-search" />
      </Animated.View>
    </GlassHeader>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing }) => ({
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  brandText: { flex: 1, alignItems: 'flex-start' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    maxWidth: '100%',
    minHeight: 32,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  chipOnHero: { backgroundColor: colors.overlay },
  chipText: { flexShrink: 1 },
  searchRow: { overflow: 'hidden', justifyContent: 'flex-start' },
}));
