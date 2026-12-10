import { Pressable, ScrollView, View } from 'react-native';

import { t } from '@/i18n';
import { formatDate, formatTime12 } from '@/lib/datetime';
import { createThemedStyles } from '@/theme';

import { AppText } from './AppText';

export type SegmentOption<T extends string> = { value: T; label: string };

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles.segment} accessibilityRole="tablist" accessibilityLabel={accessibilityLabel}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityLabel={o.label}
            accessibilityState={{ selected }}
            style={[styles.segmentItem, selected ? styles.segmentSelected : null]}
          >
            <AppText variant="label" color={selected ? 'primary' : 'textMuted'} numberOfLines={1} align="center">
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function DateStrip({
  dates,
  selected,
  onSelect,
  isDisabled,
  caption,
}: {
  dates: string[];
  selected: string | null;
  onSelect: (date: string) => void;
  isDisabled?: (date: string) => boolean;
  /** Optional small line under the day number, e.g. "3 free". */
  caption?: (date: string) => string | null;
}) {
  const styles = useStyles();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {dates.map((date) => {
        const disabled = isDisabled?.(date) ?? false;
        const isSelected = date === selected;
        const sub = caption?.(date);
        const label = `${formatDate(date, 'long')}${disabled ? `, ${t('a11y.unavailable')}` : ''}`;
        return (
          <Pressable
            key={date}
            testID={`date-${date}`}
            onPress={disabled ? undefined : () => onSelect(date)}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: isSelected, disabled }}
            style={[styles.day, isSelected ? styles.daySelected : null, disabled ? styles.dayDisabled : null]}
          >
            <AppText variant="small" color={isSelected ? 'onPrimary' : 'textMuted'} maxFontSizeMultiplier={1.3}>
              {formatDate(date, 'weekdayShort')}
            </AppText>
            <AppText variant="heading" color={isSelected ? 'onPrimary' : 'textStrong'} tabular maxFontSizeMultiplier={1.3}>
              {formatDate(date, 'dayNumber')}
            </AppText>
            <AppText variant="small" color={isSelected ? 'onPrimary' : 'textMuted'} maxFontSizeMultiplier={1.3}>
              {sub ?? formatDate(date, 'short').split(' ')[1]}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function SlotGrid({
  slots,
  selected,
  onSelect,
}: {
  slots: { time: string; available: boolean }[];
  selected: string | null;
  onSelect: (time: string) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.grid} accessibilityRole="list">
      {slots.map((s) => {
        const isSelected = s.time === selected;
        const label = `${formatTime12(s.time)}${isSelected ? `, ${t('a11y.selected')}` : ''}${!s.available ? `, ${t('a11y.unavailable')}` : ''}`;
        return (
          <Pressable
            key={s.time}
            testID={`slot-${s.time}`}
            onPress={s.available ? () => onSelect(s.time) : undefined}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: isSelected, disabled: !s.available }}
            style={[styles.slot, isSelected ? styles.slotSelected : null, !s.available ? styles.slotTaken : null]}
          >
            <AppText
              variant="label"
              tabular
              color={isSelected ? 'onPrimary' : s.available ? 'textStrong' : 'textMuted'}
              style={!s.available ? styles.strike : null}
              maxFontSizeMultiplier={1.4}
            >
              {formatTime12(s.time)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const styles = useStyles();
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <View
      style={styles.track}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: pct }}
    >
      <View style={[styles.fill, { width: `${pct}%` }]} />
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, touch }) => ({
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.neutralBg,
    borderRadius: radius.button,
    padding: spacing.xs,
    gap: spacing.xs,
  },
  segmentItem: {
    flex: 1,
    minHeight: touch.minSize,
    borderRadius: radius.button - 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  segmentSelected: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  strip: { gap: spacing.sm, paddingVertical: spacing.xs },
  day: {
    width: 64,
    minHeight: 80,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
  },
  daySelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayDisabled: { opacity: 0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: {
    minWidth: 100,
    flexGrow: 1,
    flexBasis: '30%',
    minHeight: touch.minSize,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotTaken: { backgroundColor: colors.neutralBg, borderColor: colors.border },
  strike: { textDecorationLine: 'line-through' },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.neutralBg, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.primary },
}));
