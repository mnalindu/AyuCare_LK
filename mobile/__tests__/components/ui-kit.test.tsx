import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ApiError } from '@/api/errors';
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
  SampleDataNote,
  Screen,
  SectionHeader,
  SegmentedControl,
  Skeleton,
  SlotGrid,
  StatCard,
  StatusBadge,
  TextField,
} from '@/components';

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const wrap = (ui: React.ReactElement) => <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>;

describe('UI kit', () => {
  it('AppText renders', async () => {
    await render(<AppText>Hello</AppText>);
    expect(screen.getByText('Hello')).toBeTruthy();
  });

  it('Button fires and blocks presses while loading', async () => {
    const onPress = jest.fn();
    const { rerender } = await render(<Button label="Save" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    await rerender(<Button label="Save" onPress={onPress} loading />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('TextField shows error and toggles secure text', async () => {
    await render(<TextField label="Password" secure error="Too short" value="" onChangeText={() => undefined} />);
    expect(screen.getByText('Too short')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeTruthy();
  });

  it('Card, Badge, StatusBadge, Avatar, StatCard render', async () => {
    await render(
      <Card>
        <Badge label="Teal" tone="teal" />
        <StatusBadge kind="appointment" status="CONFIRMED" />
        <StatusBadge kind="queue" status="CALLED" />
        <StatusBadge kind="priority" status="URGENT" />
        <Avatar name="Anjali Perera" />
        <StatCard label="Waiting now" value="4" />
      </Card>,
    );
    expect(screen.getByText('Confirmed')).toBeTruthy();
    expect(screen.getByText('Called')).toBeTruthy();
    expect(screen.getByText('Urgent')).toBeTruthy();
    expect(screen.getByText('AP', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
  });

  it('Skeleton renders', async () => {
    await render(<Skeleton width={100} />);
  });

  it('EmptyState action and ErrorState retry work', async () => {
    const onAction = jest.fn();
    const onRetry = jest.fn();
    await render(
      <>
        <EmptyState title="Nothing" actionLabel="Book" onAction={onAction} />
        <ErrorState error={new ApiError(0, 'NETWORK', 'x')} onRetry={onRetry} />
      </>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Book' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(onAction).toHaveBeenCalled();
    expect(onRetry).toHaveBeenCalled();
    expect(screen.getByText(/Cannot reach/)).toBeTruthy();
  });

  it('SegmentedControl selects', async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedControl
        value="a"
        onChange={onChange}
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
      />,
    );
    await fireEvent.press(screen.getByRole('tab', { name: 'B' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('DateStrip ignores disabled days', async () => {
    const onSelect = jest.fn();
    await render(
      <DateStrip dates={['2026-12-10', '2026-12-11']} selected={null} onSelect={onSelect} isDisabled={(d) => d === '2026-12-11'} />,
    );
    await fireEvent.press(screen.getByTestId('date-2026-12-11'));
    expect(onSelect).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('date-2026-12-10'));
    expect(onSelect).toHaveBeenCalledWith('2026-12-10');
  });

  it('SlotGrid shows 12-hour times and ignores taken slots', async () => {
    const onSelect = jest.fn();
    await render(
      <SlotGrid
        slots={[
          { time: '14:00', available: true },
          { time: '14:15', available: false },
        ]}
        selected={null}
        onSelect={onSelect}
      />,
    );
    expect(screen.getByText('02:00 PM')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('slot-14:15'));
    expect(onSelect).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('slot-14:00'));
    expect(onSelect).toHaveBeenCalledWith('14:00');
  });

  it('ListRow, SectionHeader and ProgressBar render', async () => {
    const onPress = jest.fn();
    await render(
      <>
        <SectionHeader title="Section" actionLabel="See all" onAction={onPress} />
        <ListRow title="Row" subtitle="Sub" onPress={onPress} />
        <ProgressBar value={0.5} label="Progress" />
      </>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Row, Sub' }));
    expect(onPress).toHaveBeenCalled();
  });

  it('ConfirmSheet confirms and cancels', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    await render(
      wrap(
        <ConfirmSheet visible title="Sure?" confirmLabel="Yes" cancelLabel="No" onConfirm={onConfirm} onCancel={onCancel} destructive />,
      ),
    );
    await fireEvent.press(screen.getByTestId('confirm-sheet-confirm'));
    expect(onConfirm).toHaveBeenCalled();
    await fireEvent.press(screen.getAllByRole('button', { name: 'No' })[1] ?? screen.getByText('No'));
    expect(onCancel).toHaveBeenCalled();
  });

  it('Screen no longer shows a demo banner; SampleDataNote shows the sample data line in mock mode', async () => {
    await render(
      wrap(
        <Screen title="Profile">
          <SampleDataNote />
        </Screen>,
      ),
    );
    expect(screen.queryByTestId('demo-banner')).toBeNull();
    expect(screen.getByTestId('sample-data-note')).toBeTruthy();
    expect(screen.getByText(/Sample data mode/)).toBeTruthy();
  });
});
