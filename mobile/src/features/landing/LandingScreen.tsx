import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { RefreshControl, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { GlassBlurTarget, OfflineBanner, useToast } from '@/components';
import { chainOf } from '@/api/directory';
import { heroImages } from '@/config/media';
import { useDirectory } from '@/features/directory/hooks';
import { t } from '@/i18n';
import { selectBranch, useBranch } from '@/session/branch';
import { homeFor } from '@/session/guards';
import { setPostSignInTarget } from '@/session/intent';
import { useSession } from '@/session/session';
import { createThemedStyles, useTheme } from '@/theme';
import type { Branch } from '@/types';

import { HeroCarousel } from './HeroCarousel';
import { usePublicDoctors } from './hooks';
import { LandingHeader } from './LandingHeader';
import { RevealSection } from './RevealSection';
import {
  AboutSection,
  DoctorsSection,
  FaqSection,
  FooterSection,
  HospitalsSection,
  HowItWorksSection,
  ServicesSection,
  VideoBand,
} from './sections';

/** Public landing page shown before sign-in. */
export function LandingScreen() {
  const styles = useStyles();
  const { colors, motion, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const toast = useToast();
  const { status, user } = useSession();
  const { branch } = useBranch();
  const directory = useDirectory();
  const doctors = usePublicDoctors(branch);

  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const blurRef = useRef<ComponentRef<typeof View>>(null);
  const scrollY = useSharedValue(0);
  const [viewportHeight, setViewportHeight] = useState(windowHeight);
  const [solid, setSolid] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const aboutY = useRef(0);

  const glassAt = motion.header.glassAt;
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.set(e.contentOffset.y);
  });
  const progress = useDerivedValue(() => interpolate(scrollY.get(), [0, glassAt], [0, 1], Extrapolation.CLAMP));
  // Text colors and the status bar switch once per threshold crossing, never per frame.
  useAnimatedReaction(
    () => scrollY.get() > glassAt,
    (now, before) => {
      if (now !== before) scheduleOnRN(setSolid, now);
    },
    [glassAt],
  );

  const signedIn = status === 'signedIn' && user !== null;
  const chain = directory.data ? chainOf(directory.data, branch) : null;

  const openPicker = useCallback((next?: 'sign-in') => {
    router.push(next ? { pathname: '/branch-picker', params: { next } } : '/branch-picker');
  }, []);

  const goSignIn = useCallback(() => {
    if (branch) router.push('/sign-in');
    else openPicker('sign-in');
  }, [branch, openPicker]);

  const onBook = () => {
    if (signedIn && user) {
      router.push(user.role === 'PATIENT' ? '/book' : homeFor(user.role));
      return;
    }
    setPostSignInTarget('/book');
    goSignIn();
  };

  const onAvatar = () => {
    if (signedIn && user) router.push(homeFor(user.role));
    else goSignIn();
  };

  const onSearch = () => router.push('/search');
  const onSeeAllDoctors = () => router.push({ pathname: '/search', params: { filter: 'doctors' } });

  const onSelect = async (b: Branch) => {
    await selectBranch(b);
    toast.show(t('branch.selectedToast', { name: b.name }), 'success');
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([directory.refetch(), branch ? doctors.refetch() : Promise.resolve()]);
    } finally {
      setRefreshing(false);
    }
  };

  const scrollToAbout = () => {
    scrollRef.current?.scrollTo({ y: Math.max(0, aboutY.current - insets.top - 64), animated: true });
  };

  const heroHeight = Math.round(windowHeight * motion.hero.heightRatio);
  const statusStyle = solid ? (scheme === 'dark' ? 'light' : 'dark') : 'light';

  return (
    <View style={styles.root} testID="landing-screen">
      <StatusBar style={statusStyle} />
      <GlassBlurTarget ref={blurRef} style={styles.root}>
        <Animated.ScrollView
          ref={scrollRef}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onLayout={(e: LayoutChangeEvent) => setViewportHeight(e.nativeEvent.layout.height)}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.onImage} colors={[colors.primary]} progressViewOffset={insets.top + 64} />
          }
        >
          <HeroCarousel
            images={heroImages}
            height={heroHeight}
            scrollY={scrollY}
            topInset={insets.top}
            onBook={onBook}
            onFindDoctor={onSearch}
          />
          <View style={styles.offline}>
            <OfflineBanner />
          </View>
          <RevealSection scrollY={scrollY} viewportHeight={viewportHeight} testID="section-hospitals">
            <HospitalsSection
              directory={directory.data}
              isLoading={directory.isPending}
              error={directory.error}
              retrying={directory.isFetching}
              onRetry={() => directory.refetch()}
              selected={branch}
              onSelect={onSelect}
            />
          </RevealSection>
          <RevealSection scrollY={scrollY} viewportHeight={viewportHeight} testID="section-services">
            <ServicesSection />
          </RevealSection>
          <RevealSection scrollY={scrollY} viewportHeight={viewportHeight} testID="section-how">
            <HowItWorksSection />
          </RevealSection>
          <RevealSection scrollY={scrollY} viewportHeight={viewportHeight} testID="section-video">
            <VideoBand scrollY={scrollY} viewportHeight={viewportHeight} />
          </RevealSection>
          <RevealSection scrollY={scrollY} viewportHeight={viewportHeight} testID="section-doctors">
            <DoctorsSection
              branch={branch}
              doctors={doctors.data}
              isLoading={doctors.isPending}
              error={doctors.error}
              retrying={doctors.isFetching}
              onRetry={() => doctors.refetch()}
              onChooseHospital={() => openPicker()}
              onSeeAll={onSeeAllDoctors}
            />
          </RevealSection>
          <RevealSection
            scrollY={scrollY}
            viewportHeight={viewportHeight}
            testID="section-about"
            onLayoutY={(y) => {
              aboutY.current = y;
            }}
          >
            <AboutSection />
          </RevealSection>
          <RevealSection scrollY={scrollY} viewportHeight={viewportHeight} testID="section-faq">
            <FaqSection />
          </RevealSection>
          <RevealSection scrollY={scrollY} viewportHeight={viewportHeight}>
            <FooterSection
              branch={branch}
              chain={chain}
              onAbout={scrollToAbout}
              onPrivacy={() => router.push('/privacy')}
              onCredits={() => router.push('/credits')}
            />
          </RevealSection>
        </Animated.ScrollView>
      </GlassBlurTarget>
      <LandingHeader
        progress={progress}
        solid={solid}
        branchName={branch ? branch.name : null}
        branchIsSample={branch?.isSample ?? false}
        userName={signedIn && user ? user.fullName : null}
        onBranch={() => openPicker()}
        onSearch={onSearch}
        onAvatar={onAvatar}
        blurTarget={blurRef}
      />
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, spacing }) => ({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: spacing.xl },
  offline: { paddingHorizontal: spacing.screen, paddingTop: spacing.sm },
}));
