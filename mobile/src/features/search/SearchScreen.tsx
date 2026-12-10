import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppText,
  Avatar,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  InfoCard,
  ListRow,
  OfflineBanner,
  SearchField,
  SectionHeading,
  SkeletonList,
  useToast,
} from '@/components';
import { usePublicDoctors } from '@/features/landing/hooks';
import { useDirectory } from '@/features/directory/hooks';
import { t } from '@/i18n';
import { useDebouncedValue } from '@/lib/hooks';
import { selectBranch, useBranch } from '@/session/branch';
import { useSession } from '@/session/session';
import { createThemedStyles, useTheme } from '@/theme';
import type { Branch, PublicDoctor } from '@/types';

import { bookDoctorFromSearch } from './bookFromSearch';
import { DoctorProfileSheet } from './DoctorProfileSheet';
import { useRecentSearches } from './recent';
import { countResults, normalizeQuery, SEARCH_DEBOUNCE_MS, searchAll, type SearchFilter, type SearchGroup } from './searchLogic';

/** Search: doctors, specialties and services of the selected branch, plus hospitals from the directory. */
export function SearchScreen() {
  const styles = useStyles();
  const { colors, motion } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const params = useLocalSearchParams<{ filter?: string; q?: string }>();
  const filter: SearchFilter = params.filter === 'doctors' ? 'doctors' : 'all';
  const { status, user } = useSession();
  const signedIn = status === 'signedIn' && user !== null;
  const { branch } = useBranch();
  const directory = useDirectory();
  const doctors = usePublicDoctors(branch);
  const { recent, add: addRecent, clear: clearRecent } = useRecentSearches();

  const [query, setQuery] = useState(typeof params.q === 'string' ? params.q : '');
  const debounced = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const [profile, setProfile] = useState<PublicDoctor | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Shared-element-like entrance: the field rises to the top while the content fades in.
  // Reduced motion: a plain fade.
  const reduce = useReducedMotion();
  const enter = useSharedValue(0);
  useEffect(() => {
    enter.set(withTiming(1, { duration: reduce ? motion.duration.fast : motion.duration.base, easing: motion.easing }));
  }, [enter, reduce, motion.duration.fast, motion.duration.base, motion.easing]);
  const rise = reduce ? 0 : motion.search.fieldRise;
  const fieldStyle = useAnimatedStyle(() => ({
    opacity: enter.get(),
    transform: [{ translateY: (1 - enter.get()) * rise }],
  }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: enter.get() }));

  const needle = normalizeQuery(debounced);
  const groups = useMemo(
    () => searchAll({ query: debounced, doctors: doctors.data, directory: directory.data, branch, filter }),
    [debounced, doctors.data, directory.data, branch, filter],
  );
  const total = countResults(groups);
  const doctorsLoading = branch !== null && doctors.isPending;
  const loading = needle ? doctorsLoading || directory.isPending : filter === 'doctors' && doctorsLoading;

  const remember = () => {
    if (needle) void addRecent(debounced);
  };

  const onBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([directory.refetch(), branch ? doctors.refetch() : Promise.resolve()]);
    } finally {
      setRefreshing(false);
    }
  };

  const onHospital = async (b: Branch) => {
    remember();
    if (b.id === branch?.id) return;
    // Signed in: switching signs out of the current branch, which the picker confirms first.
    if (signedIn) {
      router.push('/branch-picker');
      return;
    }
    await selectBranch(b);
    toast.show(t('branch.selectedToast', { name: b.name }), 'success');
  };

  const onBook = (doctor: PublicDoctor) => {
    const result = bookDoctorFromSearch(doctor, { signedIn, role: user?.role ?? null, hasBranch: branch !== null });
    setProfile(null);
    if (result.kind === 'patientsOnly') {
      toast.show(t('search.patientsOnly'), 'info');
      return;
    }
    router.push(result.href);
  };

  const renderGroup = (group: SearchGroup) => {
    switch (group.key) {
      case 'doctors':
        return (
          <GroupBlock
            key="doctors"
            title={t('search.group.doctors')}
            subtitle={branch ? t('search.doctorsAt', { name: branch.name }) : undefined}
          >
            {group.items.map((d) => (
              <ListRow
                key={d.id}
                testID={`search-doctor-${d.id}`}
                title={t('common.dr', { name: d.fullName })}
                subtitle={d.specialty}
                left={<Avatar name={d.fullName} size={40} />}
                accessibilityLabel={t('search.doctorLabel', { name: d.fullName, specialty: d.specialty })}
                onPress={() => {
                  remember();
                  setProfile(d);
                }}
              />
            ))}
          </GroupBlock>
        );
      case 'specialties':
        return (
          <GroupBlock key="specialties" title={t('search.group.specialties')}>
            {group.items.map((s) => (
              <ListRow
                key={s.name}
                testID={`search-specialty-${s.name}`}
                title={s.name}
                subtitle={t('search.specialtyCount', { count: s.doctorCount })}
                left={<RowIcon name="medkit-outline" />}
                accessibilityLabel={t('search.specialtyLabel', { name: s.name, count: s.doctorCount })}
                onPress={() => {
                  void addRecent(s.name);
                  setQuery(s.name);
                }}
              />
            ))}
          </GroupBlock>
        );
      case 'services':
        return (
          <GroupBlock key="services" title={t('search.group.services')}>
            {group.items.map((s) => (
              <ListRow key={s} testID={`search-service-${s}`} title={s} left={<RowIcon name="pulse-outline" />} />
            ))}
          </GroupBlock>
        );
      case 'hospitals':
        return (
          <GroupBlock key="hospitals" title={t('search.group.hospitals')}>
            {group.items.map(({ branch: b, chain }) => {
              const name = chain ? t('branch.fullName', { chain: chain.name, branch: b.name }) : b.name;
              const current = b.id === branch?.id;
              return (
                <ListRow
                  key={b.id}
                  testID={`search-hospital-${b.id}`}
                  title={name}
                  subtitle={b.city}
                  meta={current ? t('search.hospitalCurrent') : undefined}
                  left={<RowIcon name="business-outline" />}
                  accessibilityLabel={
                    current ? `${name}, ${b.city}, ${t('search.hospitalCurrent')}` : t('search.hospitalLabel', { name, city: b.city })
                  }
                  onPress={() => void onHospital(b)}
                />
              );
            })}
          </GroupBlock>
        );
    }
  };

  const recentBlock =
    recent.length > 0 ? (
      <View style={styles.group} testID="recent-searches">
        <SectionHeading title={t('search.recent')} actionLabel={t('search.clearRecentLabel')} onAction={() => void clearRecent()} />
        <Card style={styles.list}>
          {recent.map((q, i) => (
            <View key={q}>
              {i > 0 ? <Divider /> : null}
              <ListRow
                testID={`recent-${i}`}
                title={q}
                left={<RowIcon name="time-outline" />}
                accessibilityLabel={t('search.recentItem', { query: q })}
                onPress={() => setQuery(q)}
              />
            </View>
          ))}
        </Card>
      </View>
    ) : null;

  let body: ReactNode;
  if (loading) {
    body = <SkeletonList count={3} lines={1} />;
  } else if (!needle) {
    const browse = filter === 'doctors' ? groups.map(renderGroup) : null;
    body = (
      <>
        {recentBlock}
        {browse}
        {!recentBlock && !(browse && browse.length) ? (
          <EmptyState icon="search-outline" title={t('search.startTitle')} body={t('search.startBody')} />
        ) : null}
      </>
    );
  } else if (total === 0) {
    body = (
      <EmptyState
        icon="search-outline"
        title={t('search.noResultsTitle', { query: debounced.trim() })}
        body={t('search.noResultsBody')}
      />
    );
  } else {
    body = groups.map(renderGroup);
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]} testID="search-screen">
      <Animated.View style={[styles.top, fieldStyle]}>
        <IconButton icon="arrow-back" accessibilityLabel={t('common.back')} onPress={onBack} testID="search-back" />
        <SearchField
          testID="search-input"
          value={query}
          onChangeText={setQuery}
          placeholder={filter === 'doctors' ? t('search.placeholderDoctors') : t('search.placeholder')}
          accessibilityLabel={t('search.label')}
          autoFocus
          onSubmitEditing={() => {
            if (normalizeQuery(query)) void addRecent(query);
          }}
          style={styles.field}
        />
      </Animated.View>
      <Animated.View style={[styles.flex, contentStyle]}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + styles.content.paddingBottom }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
        >
          <OfflineBanner />
          {!branch ? (
            <InfoCard tone="primary" icon="business-outline" title={t('search.chooseHospitalTitle')} body={t('search.chooseHospitalBody')} testID="search-choose-hospital">
              <Button
                label={t('search.chooseHospital')}
                variant="outline"
                block={false}
                onPress={() => router.push('/branch-picker')}
                testID="search-choose-hospital-button"
              />
            </InfoCard>
          ) : null}
          {branch && doctors.isError && !doctors.data ? (
            <ErrorState error={doctors.error} onRetry={() => doctors.refetch()} retrying={doctors.isFetching} />
          ) : null}
          {needle && !loading ? (
            <AppText variant="caption" color="textMuted" accessibilityLiveRegion="polite" testID="search-result-count">
              {t('search.resultCount', { count: total })}
            </AppText>
          ) : null}
          {body}
        </ScrollView>
      </Animated.View>
      <DoctorProfileSheet doctor={profile} signInFirst={!signedIn} onBook={onBook} onClose={() => setProfile(null)} />
    </View>
  );
}

function GroupBlock({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode[] }) {
  const styles = useStyles();
  return (
    <View style={styles.group}>
      <SectionHeading title={title} subtitle={subtitle} />
      <Card style={styles.list}>
        {children.map((child, i) => (
          <View key={i}>
            {i > 0 ? <Divider /> : null}
            {child}
          </View>
        ))}
      </Card>
    </View>
  );
}

function RowIcon({ name }: { name: ComponentProps<typeof Ionicons>['name'] }) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  return (
    <View style={styles.rowIcon}>
      <Ionicons name={name} size={iconSize.md} color={colors.primary} />
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, touch }) => ({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.xs,
    paddingRight: spacing.screen,
    paddingVertical: spacing.sm,
  },
  field: { flex: 1 },
  content: { paddingHorizontal: spacing.screen, paddingTop: spacing.sm, paddingBottom: spacing.xl, gap: spacing.lg },
  group: { gap: spacing.sm },
  list: { padding: 0, overflow: 'hidden' },
  rowIcon: {
    width: touch.minSize - spacing.sm,
    height: touch.minSize - spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
