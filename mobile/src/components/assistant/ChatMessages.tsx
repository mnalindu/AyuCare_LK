import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AnimatedPressable, AppText, Button, Card } from '@/components';
import { assistantStrings } from '@/features/assistant/strings';
import type { AssistantAction, ChatMessage } from '@/features/assistant/types';
import { formatTimestampTime } from '@/lib/datetime';
import { createThemedStyles, useTheme } from '@/theme';

import { HelperAvatar } from './HelperAvatar';

const s = assistantStrings.chat;
/** Small avatar beside assistant bubbles (dp). */
export const BUBBLE_AVATAR_SIZE = 28;

function isDialAction(action: AssistantAction): boolean {
  return action.route.startsWith('tel:');
}

export type MessageBubbleProps = {
  message: ChatMessage;
  /** Chips are only shown under the newest assistant message. */
  showChips: boolean;
  onAction: (action: AssistantAction) => void;
  onChip: (text: string) => void;
  chipsDisabled?: boolean;
};

/** One chat message. Assistant: left, surface, avatar. User: right, primary. Long press shows the time. */
export const MessageBubble = memo(function MessageBubble({ message, showChips, onAction, onChip, chipsDisabled }: MessageBubbleProps) {
  const styles = useStyles();
  const { colors, iconSize } = useTheme();
  const [showTime, setShowTime] = useState(false);
  const mine = message.role === 'user';
  const safety = message.kind === 'safety';
  const card = message.kind === 'card';
  const time = formatTimestampTime(message.createdAt);
  const dialActions = (message.actions ?? []).filter(isDialAction);
  const navActions = (message.actions ?? []).filter((a) => !isDialAction(a));

  const body = (
    <AppText variant="body" color={mine ? 'onPrimary' : safety ? 'danger' : 'textStrong'} selectable={false}>
      {message.text}
    </AppText>
  );

  return (
    <View style={[styles.row, mine ? styles.rowMine : styles.rowTheirs]} testID={`chat-message-${message.role}`}>
      {!mine ? (
        <View style={styles.avatar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <HelperAvatar size={BUBBLE_AVATAR_SIZE} />
        </View>
      ) : null}
      <View style={[styles.column, mine ? styles.columnMine : null]}>
        <Pressable
          onLongPress={() => setShowTime((v) => !v)}
          accessibilityRole="text"
          accessibilityHint={s.timestampHint}
          accessibilityLabel={mine ? `${s.you}: ${message.text}` : message.text}
          testID={`chat-bubble-${message.id}`}
        >
          {card ? (
            <Card tone="muted" style={styles.card}>
              <View style={styles.cardHead}>
                <Ionicons name="information-circle-outline" size={iconSize.md} color={colors.primary} />
                <View style={styles.flex}>{body}</View>
              </View>
            </Card>
          ) : (
            <View style={[styles.bubble, mine ? styles.mine : safety ? styles.safety : styles.theirs]}>
              {safety ? (
                <View style={styles.cardHead}>
                  <Ionicons name="warning-outline" size={iconSize.md} color={colors.danger} />
                  <View style={styles.flex}>{body}</View>
                </View>
              ) : (
                body
              )}
            </View>
          )}
        </Pressable>
        {showTime && time ? (
          <AppText variant="small" color="textMuted" style={mine ? styles.timeMine : null} tabular testID="chat-message-time">
            {s.sentAt(time)}
          </AppText>
        ) : null}
        {dialActions.map((a) => (
          <Button
            key={a.route}
            label={a.label}
            icon="call-outline"
            variant="destructive"
            block={false}
            onPress={() => onAction(a)}
            testID="chat-call-button"
          />
        ))}
        {navActions.length ? (
          <View style={styles.actions}>
            {navActions.map((a) => (
              <Button
                key={`${a.route}-${a.label}`}
                label={a.label}
                icon="arrow-forward-outline"
                variant="secondary"
                block={false}
                onPress={() => onAction(a)}
                testID={`chat-action-${a.label}`}
              />
            ))}
          </View>
        ) : null}
        {showChips && message.chips?.length ? (
          <View style={styles.chips}>
            {message.chips.map((c) => (
              <Chip key={c} label={c} onPress={() => onChip(c)} disabled={chipsDisabled} testID={`chat-chip-${c}`} />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
});

export type ChipProps = { label: string; onPress: () => void; disabled?: boolean; testID?: string };

/** Tappable suggested question. */
export function Chip({ label, onPress, disabled, testID }: ChipProps) {
  const styles = useStyles();
  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={CHIP_HIT_SLOP}
      style={[styles.chip, disabled ? styles.disabled : null]}
      testID={testID}
    >
      <AppText variant="label" color="primary" numberOfLines={1}>
        {label}
      </AppText>
    </AnimatedPressable>
  );
}

/** Chips are 40 dp tall; the slop brings the touch target to 48 dp. */
const CHIP_HIT_SLOP = 4;
const DOT_COUNT = 3;

function TypingDot({ index, reduce }: { index: number; reduce: boolean }) {
  const styles = useStyles();
  const { motion } = useTheme();
  const v = useSharedValue(0);
  useEffect(() => {
    if (reduce) {
      cancelAnimation(v);
      v.set(0.5);
      return;
    }
    const d = motion.duration.slow;
    v.set(withDelay(index * motion.stagger * 2, withRepeat(withSequence(withTiming(1, { duration: d }), withTiming(0, { duration: d })), -1)));
    return () => cancelAnimation(v);
  }, [index, motion.duration.slow, motion.stagger, reduce, v]);
  const style = useAnimatedStyle(() => ({ opacity: 0.35 + v.get() * 0.65, transform: [{ translateY: -v.get() * 3 }] }));
  return <Animated.View style={[styles.dot, style]} />;
}

/** Three softly bouncing dots while the helper "types". Static with reduce motion. */
export function TypingIndicator({ name }: { name: string }) {
  const styles = useStyles();
  const reduce = useReducedMotion();
  return (
    <View
      style={[styles.row, styles.rowTheirs]}
      accessibilityLabel={s.typing(name)}
      accessibilityLiveRegion="polite"
      testID="chat-typing"
    >
      <View style={styles.avatar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <HelperAvatar size={BUBBLE_AVATAR_SIZE} />
      </View>
      <View style={[styles.bubble, styles.theirs, styles.typing]}>
        {Array.from({ length: DOT_COUNT }, (_, i) => (
          <TypingDot key={i} index={i} reduce={reduce} />
        ))}
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, touch }) => ({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, marginBottom: spacing.md },
  rowMine: { justifyContent: 'flex-end' },
  rowTheirs: { justifyContent: 'flex-start' },
  avatar: { width: BUBBLE_AVATAR_SIZE, height: BUBBLE_AVATAR_SIZE, alignSelf: 'flex-start' },
  column: { maxWidth: '82%', gap: spacing.xs, alignItems: 'flex-start', flexShrink: 1 },
  columnMine: { alignItems: 'flex-end' },
  bubble: { borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderWidth: StyleSheet.hairlineWidth },
  mine: { backgroundColor: colors.primary, borderColor: colors.primary, borderBottomRightRadius: radius.sm / 2 },
  theirs: { backgroundColor: colors.surface, borderColor: colors.border, borderBottomLeftRadius: radius.sm / 2 },
  safety: { backgroundColor: colors.dangerBg, borderColor: colors.danger, borderBottomLeftRadius: radius.sm / 2 },
  card: { padding: spacing.md },
  cardHead: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  flex: { flexShrink: 1 },
  timeMine: { textAlign: 'right' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: touch.minSize - spacing.sm,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primarySoftPressed,
    backgroundColor: colors.primarySoft,
  },
  disabled: { opacity: 0.45 },
  typing: { flexDirection: 'row', gap: spacing.xs, paddingVertical: spacing.md, alignItems: 'center' },
  dot: { width: spacing.sm, height: spacing.sm, borderRadius: spacing.xs, backgroundColor: colors.textMuted },
}));
