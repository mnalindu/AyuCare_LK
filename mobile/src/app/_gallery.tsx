import { Redirect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ApiError } from '@/api/errors';
import {
  Accordion,
  AppText,
  Avatar,
  AyuCareLogo,
  AvatarButton,
  Badge,
  Button,
  Card,
  ConfirmSheet,
  DateStrip,
  EmptyState,
  ErrorState,
  FadeInView,
  FeatureCard,
  GlassHeader,
  GlassSurface,
  IconButton,
  InfoCard,
  ListRow,
  PageIndicator,
  ProgressBar,
  Screen,
  SearchField,
  SectionHeader,
  SectionHeading,
  SegmentedControl,
  SkeletonCard,
  SlotGrid,
  StatCard,
  StatusBadge,
  TextField,
  ThemeToggle,
  themeModeLabel,
  useToast,
} from '@/components';
import { addDays, todayColombo } from '@/lib/datetime';
import { createThemedStyles, THEME_MODES, ThemeScope, useTheme, type ColorScheme, type ThemeMode } from '@/theme';

/** Every UI kit component, rendered once per scheme. */
function GallerySection({ scheme }: { scheme: ColorScheme }) {
  const styles = useStyles();
  const toast = useToast();
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a');
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [replay, setReplay] = useState(0);
  const today = todayColombo();
  const dates = Array.from({ length: 14 }, (_, i) => addDays(today, i));

  return (
    <View style={styles.panel}>
      <SectionHeading eyebrow={scheme === 'dark' ? 'Dark theme' : 'Light theme'} title="Components" subtitle="Design system 2.0" />
      <SectionHeader title="Logo" />
      <View style={styles.wrapRow}>
        <AyuCareLogo variant="mark" size={40} />
        <AyuCareLogo variant="full" size={40} />
      </View>
      <AyuCareLogo key={`logo-${replay}`} variant="full" size={56} animated />
      <Button label="Replay logo intro" variant="outline" onPress={() => setReplay((n) => n + 1)} />
      <GlassHeader
        title="AyuCare"
        right={
          <>
            <ThemeToggle />
            <AvatarButton name={null} onPress={() => toast.show('Avatar', 'info')} />
          </>
        }
      >
        <SearchField placeholder="Search doctors, specialties, services" onPress={() => toast.show('Search', 'info')} />
      </GlassHeader>
      <GlassSurface style={styles.glass}>
        <AppText variant="bodySmall">Glass surface (solid fallback on Android without a blur target)</AppText>
      </GlassSurface>

      <SectionHeader title="Text" />
      <AppText variant="display" tabular>
        A-07
      </AppText>
      <AppText variant="h1">Heading 1</AppText>
      <AppText variant="h2">Heading 2</AppText>
      <AppText variant="h3">Heading 3</AppText>
      <AppText variant="body" color="textMuted">
        Body muted
      </AppText>

      <SectionHeader title="Buttons" />
      <View style={styles.stack}>
        <Button label="Primary" onPress={() => toast.show('Saved')} />
        <Button label="Secondary" variant="secondary" onPress={() => toast.show('Info', 'info')} />
        <Button label="Outline" variant="outline" onPress={() => toast.show('Error', 'error')} />
        <Button label="Ghost" variant="ghost" onPress={() => undefined} />
        <Button label="Destructive" variant="destructive" onPress={() => setSheet(true)} />
        <Button label="Loading" loading onPress={() => undefined} />
      </View>
      <View style={styles.wrapRow}>
        <IconButton icon="notifications-outline" accessibilityLabel="Notifications" onPress={() => undefined} />
        <IconButton icon="heart-outline" variant="tonal" accessibilityLabel="Favourite" onPress={() => undefined} />
        <IconButton icon="add" variant="filled" accessibilityLabel="Add" onPress={() => undefined} />
        <IconButton icon="search" variant="glass" accessibilityLabel="Search" onPress={() => undefined} />
        <AvatarButton name="Anjali Perera" onPress={() => undefined} />
      </View>

      <SectionHeader title="Badges" />
      <View style={styles.wrapRow}>
        <Badge label="Teal" tone="teal" />
        <StatusBadge kind="appointment" status="CONFIRMED" />
        <StatusBadge kind="queue" status="WAITING" />
        <StatusBadge kind="priority" status="URGENT" />
      </View>

      <SectionHeader title="Inputs" />
      <SearchField placeholder="Search" value={query} onChangeText={setQuery} />
      <TextField label="Email" placeholder="name@example.com" />
      <TextField label="Password" secure error="Use at least 10 characters." />
      <SegmentedControl
        value={seg}
        onChange={setSeg}
        options={[
          { value: 'a', label: 'Upcoming' },
          { value: 'b', label: 'Past' },
          { value: 'c', label: 'Cancelled' },
        ]}
      />
      <DateStrip dates={dates} selected={date} onSelect={setDate} isDisabled={(d) => d === dates[3]} />
      <SlotGrid
        slots={[
          { time: '08:00', available: true },
          { time: '08:15', available: false },
          { time: '08:30', available: true },
        ]}
        selected={slot}
        onSelect={setSlot}
      />

      <SectionHeader title="Cards and rows" />
      <Card>
        <ListRow title="Dr Anjali Perera" subtitle="General Medicine" left={<Avatar name="Anjali Perera" />} onPress={() => undefined} />
      </Card>
      <View style={styles.wrapRow}>
        <StatCard label="Appointments today" value="12" />
        <StatCard label="Waiting now" value="4" />
      </View>
      <FadeInView index={0}>
        <FeatureCard icon="calendar-outline" title="Online appointment booking" body="Pick a doctor and a time." onPress={() => undefined} />
      </FadeInView>
      <FadeInView index={1}>
        <FeatureCard icon="document-text-outline" title="Health records access" badge="Coming soon" />
      </FadeInView>
      <InfoCard tone="info" title="Good to know" body="Arrive 10 minutes before your time." />
      <InfoCard tone="warning" body="This doctor has few free slots this week." />
      <Accordion title="How does the queue work?" subtitle="Tap to expand">
        <AppText variant="bodySmall" color="textMuted">
          Your number is called in order, with priority for urgent cases.
        </AppText>
      </Accordion>
      <PageIndicator count={6} index={page} />
      <Button label="Next slide" variant="outline" onPress={() => setPage((p) => (p + 1) % 6)} />
      <ProgressBar value={0.4} label="Progress" />
      <SkeletonCard />
      <EmptyState title="No appointments" body="Book a visit." actionLabel="Book" onAction={() => undefined} />
      <ErrorState error={new ApiError(0, 'NETWORK', 'x')} onRetry={() => undefined} />
      <ConfirmSheet
        visible={sheet}
        title="Cancel this appointment?"
        body="This cannot be undone."
        confirmLabel="Yes, cancel"
        destructive
        onConfirm={() => setSheet(false)}
        onCancel={() => setSheet(false)}
      />
    </View>
  );
}

/** Dev-only visual check of every UI kit component in both themes. Open /_gallery in a dev build. */
export default function Gallery() {
  const { mode, setMode } = useTheme();
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <SegmentedControl<ThemeMode>
        accessibilityLabel="Appearance"
        value={mode}
        onChange={setMode}
        options={THEME_MODES.map((m) => ({ value: m, label: themeModeLabel(m) }))}
      />
      <ThemeScope scheme="light">
        <GallerySection scheme="light" />
      </ThemeScope>
      <ThemeScope scheme="dark">
        <GallerySection scheme="dark" />
      </ThemeScope>
    </Screen>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing }) => ({
  panel: { backgroundColor: colors.background, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, gap: spacing.lg },
  stack: { gap: spacing.sm },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  glass: { padding: spacing.lg, borderRadius: radius.lg },
}));
