import { Redirect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  AppText,
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmSheet,
  DateStrip,
  EmptyState,
  ErrorState,
  ListRow,
  ProgressBar,
  Screen,
  SectionHeader,
  SegmentedControl,
  SkeletonCard,
  SlotGrid,
  StatCard,
  StatusBadge,
  TextField,
  useToast,
} from '@/components';
import { ApiError } from '@/api/errors';
import { addDays, todayColombo } from '@/lib/datetime';
import { spacing } from '@/theme';

/** Dev-only visual check of every UI kit component. Open /_gallery in a dev build. */
export default function Gallery() {
  const toast = useToast();
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a');
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  if (!__DEV__) return <Redirect href="/" />;
  const today = todayColombo();
  const dates = Array.from({ length: 14 }, (_, i) => addDays(today, i));

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <SectionHeader title="Text" />
      <AppText variant="display" tabular>
        A-07
      </AppText>
      <AppText variant="title">Title</AppText>
      <AppText variant="body" color="textMuted">
        Body muted
      </AppText>
      <SectionHeader title="Buttons" />
      <View style={{ gap: spacing.sm }}>
        <Button label="Primary" onPress={() => toast.show('Saved')} />
        <Button label="Secondary" variant="secondary" onPress={() => toast.show('Info', 'info')} />
        <Button label="Outline" variant="outline" onPress={() => toast.show('Error', 'error')} />
        <Button label="Ghost" variant="ghost" onPress={() => undefined} />
        <Button label="Destructive" variant="destructive" onPress={() => setSheet(true)} />
        <Button label="Loading" loading onPress={() => undefined} />
      </View>
      <SectionHeader title="Badges" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Badge label="Teal" tone="teal" />
        <StatusBadge kind="appointment" status="CONFIRMED" />
        <StatusBadge kind="queue" status="WAITING" />
        <StatusBadge kind="priority" status="URGENT" />
      </View>
      <SectionHeader title="Inputs" />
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
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <StatCard label="Appointments today" value="12" />
        <StatCard label="Waiting now" value="4" />
      </View>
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
    </Screen>
  );
}
