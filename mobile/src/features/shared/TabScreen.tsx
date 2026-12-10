import { router } from 'expo-router';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { RefreshControl, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedScrollHandler, useDerivedValue, useSharedValue } from 'react-native-reanimated';

import { AppText, GlassBlurTarget, GlassHeader, OfflineBanner, ThemeToggle } from '@/components';
import { BranchChip } from '@/features/directory/components';
import { createThemedStyles, useTheme } from '@/theme';

import { AccountMenuButton } from './AccountMenu';

export type TabScreenProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Show the selected hospital chip under the title (default true). */
  showBranch?: boolean;
  testID?: string;
};

/**
 * Tab page: content scrolls under a GlassHeader (title, hospital chip, theme toggle, account
 * avatar) that turns frosted as soon as the page scrolls. Scroll is tracked on the UI thread.
 */
export function TabScreen({ title, subtitle, children, refreshing = false, onRefresh, showBranch = true, testID }: TabScreenProps) {
  const styles = useStyles();
  const { colors, motion, spacing } = useTheme();
  const blurRef = useRef<ComponentRef<typeof View>>(null);
  const scrollY = useSharedValue(0);
  const [headerHeight, setHeaderHeight] = useState(0);

  const glassAt = motion.header.glassAt;
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.set(e.contentOffset.y);
  });
  const progress = useDerivedValue(() => interpolate(scrollY.get(), [0, glassAt], [0, 1], Extrapolation.CLAMP));

  const onHeaderLayout = (e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    setHeaderHeight((prev) => (prev === h ? prev : h));
  };

  return (
    <View style={styles.root} testID={testID}>
      <GlassBlurTarget ref={blurRef} style={styles.root}>
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingTop: headerHeight + spacing.sm }]}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                progressViewOffset={headerHeight}
                tintColor={colors.primary}
                colors={[colors.primary]}
                progressBackgroundColor={colors.surface}
              />
            ) : undefined
          }
        >
          <OfflineBanner />
          {subtitle ? (
            <AppText variant="body" color="textMuted">
              {subtitle}
            </AppText>
          ) : null}
          {children}
        </Animated.ScrollView>
      </GlassBlurTarget>
      <View style={styles.header} onLayout={onHeaderLayout}>
        <GlassHeader
          title={title}
          progress={progress}
          blurTarget={blurRef}
          right={
            <>
              <ThemeToggle />
              <AccountMenuButton />
            </>
          }
        >
          {showBranch ? <BranchChip onPress={() => router.push('/branch-picker')} /> : null}
        </GlassHeader>
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, spacing }) => ({
  root: { flex: 1, backgroundColor: colors.background },
  header: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  content: { paddingHorizontal: spacing.screen, paddingBottom: spacing.xxxl, gap: spacing.lg },
}));
