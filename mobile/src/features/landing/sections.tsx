import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  Accordion,
  AnimatedPressable,
  AppText,
  Avatar,
  Button,
  EmptyState,
  ErrorState,
  FadeInView,
  FeatureCard,
  InfoCard,
  SectionHeading,
  Skeleton,
  type IconName,
} from '@/components';
import { APP_VERSION } from '@/config';
import { sectionImages, videos, type MediaImage } from '@/config/media';
import { BranchRow, ChainCard, SampleBadge } from '@/features/directory/components';
import { t, type StringKey } from '@/i18n';
import { useAppActive } from '@/lib/hooks';
import { createThemedStyles, useTheme } from '@/theme';
import type { Branch, Directory, HospitalChain, PublicDoctor } from '@/types';

import { useSectionReveal } from './RevealSection';

/** Section heading that fades in with the section. */
function Heading(props: { eyebrow: string; title: string; subtitle?: string; actionLabel?: string; onAction?: () => void }) {
  const { inView } = useSectionReveal();
  return (
    <FadeInView trigger={inView} index={0}>
      <SectionHeading {...props} />
    </FadeInView>
  );
}

// ---------- 1. Choose your hospital ----------

export type HospitalsSectionProps = {
  directory: Directory | undefined;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  retrying: boolean;
  selected: Branch | null;
  onSelect: (branch: Branch) => void;
};

export function HospitalsSection({ directory, isLoading, error, onRetry, retrying, selected, onSelect }: HospitalsSectionProps) {
  const styles = useStyles();
  const { inView } = useSectionReveal();
  const [expanded, setExpanded] = useState<string | null>(selected?.chainId ?? null);

  const chains = directory?.chains ?? [];
  const expandedChain = chains.find((c) => c.id === expanded) ?? null;
  const branches = expandedChain && directory ? directory.branches.filter((b) => b.chainId === expandedChain.id) : [];

  let body;
  if (isLoading && !directory) {
    body = (
      <View style={styles.row} accessibilityLabel={t('common.loading')} accessibilityRole="progressbar">
        <Skeleton width={200} height={150} rounded={16} />
        <Skeleton width={200} height={150} rounded={16} />
      </View>
    );
  } else if (error && !directory) {
    body = <ErrorState error={error} onRetry={onRetry} retrying={retrying} />;
  } else if (chains.length === 0) {
    body = <EmptyState icon="business-outline" title={t('landing.hospitals.emptyTitle')} body={t('landing.hospitals.emptyBody')} />;
  } else {
    body = (
      <>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll} style={styles.bleed}>
          {chains.map((chain, i) => (
            <FadeInView key={chain.id} trigger={inView} index={i + 1}>
              <ChainCard
                chain={chain}
                branchCount={directory?.branches.filter((b) => b.chainId === chain.id).length ?? 0}
                expanded={expanded === chain.id}
                containsSelected={selected?.chainId === chain.id}
                onPress={() => setExpanded((cur) => (cur === chain.id ? null : chain.id))}
              />
            </FadeInView>
          ))}
        </ScrollView>
        {expandedChain ? (
          <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel={expandedChain.name}>
            {branches.map((b) => (
              <BranchRow key={b.id} branch={b} chainName={expandedChain.name} selected={selected?.id === b.id} onPress={() => onSelect(b)} />
            ))}
          </View>
        ) : null}
        {selected ? (
          <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite">
            {t('landing.hospitals.selected', { name: selected.name })}
          </AppText>
        ) : null}
      </>
    );
  }

  return (
    <View style={styles.section}>
      <Heading eyebrow={t('landing.hospitals.eyebrow')} title={t('landing.hospitals.title')} subtitle={t('landing.hospitals.subtitle')} />
      {body}
    </View>
  );
}

// ---------- 2. Our services ----------

const SERVICES: { icon: IconName; title: StringKey; body: StringKey; soon?: boolean }[] = [
  { icon: 'medkit-outline', title: 'landing.services.consultation', body: 'landing.services.consultationBody' },
  { icon: 'people-outline', title: 'landing.services.channelling', body: 'landing.services.channellingBody' },
  { icon: 'calendar-outline', title: 'landing.services.booking', body: 'landing.services.bookingBody' },
  { icon: 'timer-outline', title: 'landing.services.queue', body: 'landing.services.queueBody' },
  { icon: 'time-outline', title: 'landing.services.schedules', body: 'landing.services.schedulesBody' },
  { icon: 'document-text-outline', title: 'landing.services.records', body: 'landing.services.recordsBody', soon: true },
];

export function ServicesSection() {
  const styles = useStyles();
  const { inView } = useSectionReveal();
  return (
    <View style={styles.section}>
      <Heading eyebrow={t('landing.services.eyebrow')} title={t('landing.services.title')} />
      <View style={styles.grid}>
        {SERVICES.map((s, i) => (
          <FadeInView key={s.title} trigger={inView} index={i + 1} style={styles.gridItem}>
            <FeatureCard
              icon={s.icon}
              title={t(s.title)}
              body={t(s.body)}
              badge={s.soon ? t('landing.comingSoon') : undefined}
              badgeTone="info"
              style={styles.fill}
            />
          </FadeInView>
        ))}
      </View>
    </View>
  );
}

// ---------- 3. How it works ----------

const STEPS: { title: StringKey; body: StringKey; icon: IconName }[] = [
  { title: 'landing.how.step1', body: 'landing.how.step1Body', icon: 'business-outline' },
  { title: 'landing.how.step2', body: 'landing.how.step2Body', icon: 'calendar-outline' },
  { title: 'landing.how.step3', body: 'landing.how.step3Body', icon: 'people-outline' },
];

export function HowItWorksSection() {
  const styles = useStyles();
  const { motion } = useTheme();
  const reduce = useReducedMotion();
  const { inView } = useSectionReveal();
  const draw = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    if (reduce) draw.set(1);
  }, [reduce, draw]);

  // The connecting line grows from the first step to the last when the section scrolls in.
  useAnimatedReaction(
    () => inView.get(),
    (now, before) => {
      if (now === 1 && before !== 1 && draw.get() === 0) draw.set(withTiming(1, { duration: motion.duration.hero, easing: motion.easing }));
    },
  );
  const lineStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: draw.get() }] }));

  return (
    <View style={styles.section}>
      <Heading eyebrow={t('landing.how.eyebrow')} title={t('landing.how.title')} />
      <View style={styles.steps}>
        <View style={styles.lineTrack} pointerEvents="none">
          <Animated.View style={[styles.line, lineStyle]} />
        </View>
        {STEPS.map((s, i) => (
          <FadeInView key={s.title} trigger={inView} index={i + 1}>
            <View style={styles.step} accessible accessibilityLabel={`${t('landing.how.step', { n: i + 1 })}: ${t(s.title)}. ${t(s.body)}`}>
              <View style={styles.stepNumber}>
                <AppText variant="bodyStrong" color="onPrimary" tabular>
                  {i + 1}
                </AppText>
              </View>
              <View style={styles.flex}>
                <AppText variant="h3">{t(s.title)}</AppText>
                <AppText variant="bodySmall" color="textMuted">
                  {t(s.body)}
                </AppText>
              </View>
            </View>
          </FadeInView>
        ))}
      </View>
    </View>
  );
}

// ---------- 4. Video band ----------

function Poster({ image }: { image: MediaImage }) {
  const styles = useStyles();
  if (image.kind === 'placeholder') return <View style={[StyleSheet.absoluteFill, styles.placeholder]} />;
  return <Image source={image.source} contentFit="cover" cachePolicy="memory-disk" style={StyleSheet.absoluteFill} accessible={false} />;
}

function BandOverlay() {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <>
      <LinearGradient pointerEvents="none" colors={[colors.transparent, colors.scrim]} style={StyleSheet.absoluteFill} />
      <View style={styles.bandText}>
        <AppText variant="h2" color="onImage" accessibilityRole="header">
          {t('landing.video.title')}
        </AppText>
      </View>
    </>
  );
}

/** Muted looping clip that plays only while on screen, the screen is focused and the app is active. */
function PlayingBand({ source, poster, scrollY, viewportHeight }: { source: number; poster: MediaImage; scrollY: SharedValue<number>; viewportHeight: number }) {
  const { top, height } = useSectionReveal();
  const focused = useIsFocused();
  const active = useAppActive();
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
  });

  useAnimatedReaction(
    () => top.get() >= 0 && scrollY.get() + viewportHeight > top.get() && scrollY.get() < top.get() + height.get(),
    (now, before) => {
      if (now !== before) scheduleOnRN(setVisible, now);
    },
    [viewportHeight],
  );

  const shouldPlay = visible && focused && active;
  useEffect(() => {
    if (shouldPlay) player.play();
    else player.pause();
  }, [shouldPlay, player]);

  useEffect(() => {
    const sub = player.addListener('playingChange', (e: { isPlaying: boolean }) => setPlaying(e.isPlaying));
    return () => sub.remove();
  }, [player]);

  return (
    <>
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} />
      {playing ? null : <Poster image={poster} />}
    </>
  );
}

export function VideoBand({ scrollY, viewportHeight }: { scrollY: SharedValue<number>; viewportHeight: number }) {
  const styles = useStyles();
  const reduce = useReducedMotion();
  const video = videos.clinicCorridor;
  const canPlay = !reduce && video.kind === 'video';
  return (
    <View style={styles.band} accessible accessibilityRole="image" accessibilityLabel={`${t('landing.video.label')}. ${t('landing.video.title')}`} testID="video-band">
      {canPlay && video.kind === 'video' ? (
        <PlayingBand source={video.source} poster={video.poster} scrollY={scrollY} viewportHeight={viewportHeight} />
      ) : (
        <Poster image={video.poster} />
      )}
      <BandOverlay />
    </View>
  );
}

// ---------- 5. Find a doctor ----------

export type DoctorsSectionProps = {
  branch: Branch | null;
  doctors: PublicDoctor[] | undefined;
  isLoading: boolean;
  error: unknown;
  retrying: boolean;
  onRetry: () => void;
  onChooseHospital: () => void;
  onSeeAll: () => void;
};

export function DoctorsSection({ branch, doctors, isLoading, error, retrying, onRetry, onChooseHospital, onSeeAll }: DoctorsSectionProps) {
  const styles = useStyles();
  const { inView } = useSectionReveal();

  let body;
  if (!branch) {
    body = (
      <InfoCard tone="primary" icon="business-outline" title={t('landing.doctors.prompt')} body={t('landing.doctors.promptBody')} testID="doctors-prompt">
        <Button label={t('landing.chooseHospital')} onPress={onChooseHospital} variant="outline" block={false} style={styles.promptAction} />
      </InfoCard>
    );
  } else if (isLoading && !doctors) {
    body = (
      <View style={styles.row} accessibilityLabel={t('common.loading')} accessibilityRole="progressbar">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} width={160} height={120} rounded={16} />
        ))}
      </View>
    );
  } else if (error && !doctors) {
    body = <ErrorState error={error} onRetry={onRetry} retrying={retrying} />;
  } else if (!doctors || doctors.length === 0) {
    body = <EmptyState icon="person-outline" title={t('landing.doctors.emptyTitle')} body={t('landing.doctors.emptyBody')} />;
  } else {
    body = (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll} style={styles.bleed}>
        {doctors.map((d, i) => (
          <FadeInView key={d.id} trigger={inView} index={i + 1}>
            <AnimatedPressable
              onPress={onSeeAll}
              accessibilityRole="button"
              accessibilityLabel={`${t('common.dr', { name: d.fullName })}, ${d.specialty}`}
              style={styles.doctor}
              testID={`public-doctor-${d.id}`}
            >
              <Avatar name={d.fullName} size={48} />
              <AppText variant="bodyStrong" numberOfLines={2}>
                {t('common.dr', { name: d.fullName })}
              </AppText>
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                {d.specialty}
              </AppText>
            </AnimatedPressable>
          </FadeInView>
        ))}
      </ScrollView>
    );
  }

  return (
    <View style={styles.section}>
      <Heading
        eyebrow={t('landing.doctors.eyebrow')}
        title={t('landing.doctors.title')}
        subtitle={branch ? t('landing.doctors.atBranch', { name: branch.name }) : undefined}
        actionLabel={branch ? t('landing.doctors.seeAll') : undefined}
        onAction={branch ? onSeeAll : undefined}
      />
      {body}
    </View>
  );
}

// ---------- 6. About ----------

const VALUES: { icon: IconName; label: StringKey }[] = [
  { icon: 'eye-outline', label: 'landing.about.value1' },
  { icon: 'time-outline', label: 'landing.about.value2' },
  { icon: 'lock-closed-outline', label: 'landing.about.value3' },
];

export function AboutSection() {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const { inView } = useSectionReveal();
  return (
    <View style={styles.section}>
      <Heading eyebrow={t('landing.about.eyebrow')} title={t('landing.about.title')} />
      <FadeInView trigger={inView} index={1}>
        <View style={styles.aboutImage} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Poster image={sectionImages.doctorCheckup} />
        </View>
      </FadeInView>
      <FadeInView trigger={inView} index={2}>
        <AppText variant="body" color="textMuted">
          {t('landing.about.body')}
        </AppText>
      </FadeInView>
      <FadeInView trigger={inView} index={3} style={styles.valuesBlock}>
        <AppText variant="label" color="textStrong">
          {t('landing.about.values')}
        </AppText>
        <View style={styles.values}>
          {VALUES.map((v) => (
            <View key={v.label} style={styles.value} accessible accessibilityLabel={t(v.label)}>
              <Ionicons name={v.icon} size={iconSize.sm} color={colors.primary} />
              <AppText variant="small" color="primary">
                {t(v.label)}
              </AppText>
            </View>
          ))}
        </View>
      </FadeInView>
    </View>
  );
}

// ---------- 7. FAQ ----------

const FAQ: { q: StringKey; a: StringKey }[] = [
  { q: 'landing.faq.q1', a: 'landing.faq.a1' },
  { q: 'landing.faq.q2', a: 'landing.faq.a2' },
  { q: 'landing.faq.q3', a: 'landing.faq.a3' },
  { q: 'landing.faq.q4', a: 'landing.faq.a4' },
  { q: 'landing.faq.q5', a: 'landing.faq.a5' },
];

export function FaqSection() {
  const styles = useStyles();
  const { inView } = useSectionReveal();
  return (
    <View style={styles.section}>
      <Heading eyebrow={t('landing.faq.eyebrow')} title={t('landing.faq.title')} />
      <View style={styles.list}>
        {FAQ.map((f, i) => (
          <FadeInView key={f.q} trigger={inView} index={i + 1}>
            <Accordion title={t(f.q)}>
              <AppText variant="body" color="textMuted">
                {t(f.a)}
              </AppText>
            </Accordion>
          </FadeInView>
        ))}
      </View>
    </View>
  );
}

// ---------- 8. Footer ----------

export type FooterProps = {
  branch: Branch | null;
  chain: HospitalChain | null;
  onAbout: () => void;
  onPrivacy: () => void;
  onCredits: () => void;
};

function FooterLink({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <AnimatedPressable onPress={onPress} accessibilityRole="link" accessibilityLabel={label} style={styles.link}>
      <AppText variant="label" color="primary">
        {label}
      </AppText>
    </AnimatedPressable>
  );
}

export function FooterSection({ branch, chain, onAbout, onPrivacy, onCredits }: FooterProps) {
  const styles = useStyles();
  const contact = branch?.contact ?? null;
  const lines: string[] = [];
  if (contact?.address) lines.push(t('landing.footer.address', { value: contact.address }));
  if (contact?.phone) lines.push(t('landing.footer.phone', { value: contact.phone }));
  if (contact?.email) lines.push(t('landing.footer.email', { value: contact.email }));

  return (
    <View style={[styles.section, styles.footer]} testID="landing-footer">
      <View style={styles.contact}>
        <AppText variant="label" color="textStrong" accessibilityRole="header">
          {t('landing.footer.contact')}
        </AppText>
        {branch ? (
          <View style={styles.contactName}>
            <AppText variant="bodyStrong" style={styles.flex}>
              {chain ? `${chain.name} — ${branch.name}` : branch.name}
            </AppText>
            <SampleBadge show={branch.isSample} />
          </View>
        ) : null}
        {!branch ? (
          <AppText variant="bodySmall" color="textMuted">
            {t('landing.footer.noBranch')}
          </AppText>
        ) : lines.length === 0 ? (
          <AppText variant="bodySmall" color="textMuted">
            {t('landing.footer.noContact')}
          </AppText>
        ) : (
          lines.map((l) => (
            <AppText key={l} variant="bodySmall" color="textMuted" selectable>
              {l}
            </AppText>
          ))
        )}
      </View>
      <View style={styles.links}>
        <FooterLink label={t('landing.footer.about')} onPress={onAbout} />
        <FooterLink label={t('landing.footer.privacy')} onPress={onPrivacy} />
        <FooterLink label={t('landing.footer.credits')} onPress={onCredits} />
      </View>
      <AppText variant="caption" color="textMuted" tabular>
        {t('common.version', { version: APP_VERSION })}
      </AppText>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, touch, elevation }) => ({
  section: { paddingHorizontal: spacing.screen, paddingTop: spacing.xxl, gap: spacing.lg },
  bleed: { marginHorizontal: -spacing.screen },
  hScroll: { paddingHorizontal: spacing.screen, gap: spacing.md, paddingBottom: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.md },
  list: { gap: spacing.sm },
  flex: { flex: 1 },
  fill: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  gridItem: { flexGrow: 1, flexBasis: '45%' },
  steps: { gap: spacing.lg },
  lineTrack: { position: 'absolute', left: 19, top: 20, bottom: 20, width: 2, backgroundColor: colors.border, overflow: 'hidden' },
  line: { flex: 1, backgroundColor: colors.primary, transformOrigin: 'top' },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  stepNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  placeholder: { backgroundColor: colors.primaryPressed },
  band: { marginTop: spacing.xxl, height: 240, overflow: 'hidden', backgroundColor: colors.inverseSurface },
  bandText: { position: 'absolute', left: spacing.screen, right: spacing.screen, bottom: spacing.xl },
  promptAction: { marginTop: spacing.sm, alignSelf: 'flex-start' },
  doctor: {
    width: 160,
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    minHeight: touch.minSize,
    ...elevation.level1,
  },
  aboutImage: { height: 180, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surfaceAlt },
  valuesBlock: { gap: spacing.sm },
  values: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  value: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  footer: { paddingBottom: spacing.xxxl },
  contact: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
  },
  contactName: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  link: { minHeight: touch.minSize, justifyContent: 'center', paddingHorizontal: spacing.sm },
}));
