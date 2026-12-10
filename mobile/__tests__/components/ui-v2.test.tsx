import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  Accordion,
  AnimatedPressable,
  AvatarButton,
  FadeInView,
  FeatureCard,
  GlassHeader,
  GlassSurface,
  IconButton,
  InfoCard,
  PageIndicator,
  SearchField,
  SectionHeading,
  Skeleton,
} from '@/components';
import { ThemeProvider } from '@/theme';

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 20, left: 0, right: 0, bottom: 0 } };
const wrap = (ui: React.ReactElement, mode: 'light' | 'dark' = 'dark') => (
  <SafeAreaProvider initialMetrics={metrics}>
    <ThemeProvider initialMode={mode}>{ui}</ThemeProvider>
  </SafeAreaProvider>
);

describe('UI kit 2.0', () => {
  it('AnimatedPressable and IconButton fire presses with a button role', async () => {
    const a = jest.fn();
    const b = jest.fn();
    await render(
      wrap(
        <>
          <AnimatedPressable accessibilityLabel="Tap me" onPress={a} haptic>
            <Text>Tap</Text>
          </AnimatedPressable>
          <IconButton icon="search" accessibilityLabel="Search" onPress={b} />
        </>,
      ),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Tap me' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Search' }));
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
  });

  it('AvatarButton labels signed-out and signed-in states', async () => {
    const { rerender } = await render(wrap(<AvatarButton onPress={() => undefined} />));
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy();
    await rerender(wrap(<AvatarButton name="Anjali Perera" onPress={() => undefined} />));
    expect(screen.getByRole('button', { name: 'Account, Anjali Perera' })).toBeTruthy();
    expect(screen.getByText('AP')).toBeTruthy();
  });

  it('SearchField clears text and works as a button', async () => {
    const onChange = jest.fn();
    const onOpen = jest.fn();
    const { rerender } = await render(wrap(<SearchField placeholder="Search doctors" value="card" onChangeText={onChange} />));
    await fireEvent.press(screen.getByRole('button', { name: 'Clear search' }));
    expect(onChange).toHaveBeenCalledWith('');
    await rerender(wrap(<SearchField placeholder="Search doctors" onPress={onOpen} />));
    await fireEvent.press(screen.getByLabelText('Search doctors'));
    expect(onOpen).toHaveBeenCalled();
  });

  it('Accordion toggles and reports expanded state', async () => {
    await render(
      wrap(
        <Accordion title="How it works">
          <Text>Hidden body</Text>
        </Accordion>,
      ),
    );
    expect(screen.queryByText('Hidden body')).toBeNull();
    const header = screen.getByRole('button', { name: 'How it works' });
    expect(header.props.accessibilityState).toEqual(expect.objectContaining({ expanded: false }));
    await fireEvent.press(header);
    expect(screen.getByText('Hidden body')).toBeTruthy();
  });

  it('PageIndicator announces the current slide', async () => {
    await render(wrap(<PageIndicator count={6} index={1} />));
    expect(screen.getByLabelText('Slide 2 of 6')).toBeTruthy();
  });

  it('renders headings, cards, glass, skeleton and fade-in content', async () => {
    await render(
      wrap(
        <>
          <GlassHeader title="AyuCare" right={<IconButton icon="search" accessibilityLabel="Open search" onPress={() => undefined} />} />
          <GlassSurface testID="glass">
            <Text>On glass</Text>
          </GlassSurface>
          <SectionHeading eyebrow="Services" title="Our services" actionLabel="See all" onAction={() => undefined} />
          <FeatureCard icon="calendar-outline" title="Online booking" badge="Coming soon" />
          <InfoCard title="Tip" body="Arrive early." />
          <Skeleton />
          <FadeInView index={2}>
            <Text>Faded</Text>
          </FadeInView>
        </>,
        'light',
      ),
    );
    expect(screen.getByRole('header', { name: 'AyuCare' })).toBeTruthy();
    expect(screen.getByText('On glass')).toBeTruthy();
    expect(screen.getByText('SERVICES')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'See all' })).toBeTruthy();
    expect(screen.getByLabelText('Online booking, Coming soon')).toBeTruthy();
    expect(screen.getByText('Arrive early.')).toBeTruthy();
    expect(screen.getByText('Faded')).toBeTruthy();
  });
});
