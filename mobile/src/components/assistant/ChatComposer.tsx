import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText, IconButton } from '@/components';
import { assistantStrings } from '@/features/assistant/strings';
import { createThemedStyles, useTheme } from '@/theme';

import { Chip } from './ChatMessages';
import { MESSAGE_MAX_LENGTH } from './useChatController';

const s = assistantStrings.chat;
/** The input grows up to this many lines, then scrolls. */
const MAX_LINES = 4;
/** Show the character counter from this length. */
const COUNTER_FROM = MESSAGE_MAX_LENGTH - 100;

export type ChatComposerProps = {
  chips: readonly string[];
  busy: boolean;
  bottomInset: number;
  onSend: (text: string) => void;
};

/** Quick topic chips plus a multiline input (≤ 4 lines, 500 characters, 16 sp) and a send button. */
export function ChatComposer({ chips, busy, bottomInset, onSend }: ChatComposerProps) {
  const styles = useStyles();
  const { colors, scheme, typography, spacing } = useTheme();
  const [text, setText] = useState('');
  const empty = text.trim().length === 0;
  const lineHeight = typography.body.lineHeight;

  const submit = () => {
    if (empty || busy) return;
    onSend(text);
    setText('');
  };

  return (
    <View style={[styles.wrap, { paddingBottom: bottomInset + spacing.sm }]}>
      {chips.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          keyboardShouldPersistTaps="handled"
          accessibilityLabel={s.quickTopics}
        >
          {chips.map((c) => (
            <Chip key={c} label={c} onPress={() => onSend(c)} disabled={busy} testID={`chat-quick-${c}`} />
          ))}
        </ScrollView>
      ) : null}
      <View style={styles.row}>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder={s.inputPlaceholder}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={s.inputLabel}
          keyboardAppearance={scheme}
          selectionColor={colors.primary}
          maxFontSizeMultiplier={1.6}
          style={[styles.input, { maxHeight: lineHeight * MAX_LINES + spacing.sm * 2 }]}
          testID="chat-input"
        />
        <IconButton
          icon="arrow-up"
          variant="filled"
          accessibilityLabel={s.send}
          onPress={submit}
          disabled={empty || busy}
          haptic
          testID="chat-send"
        />
      </View>
      {text.length >= COUNTER_FROM ? (
        <AppText variant="small" color={text.length >= MESSAGE_MAX_LENGTH ? 'danger' : 'textMuted'} align="right" tabular accessibilityLiveRegion="polite">
          {s.counter(text.length, MESSAGE_MAX_LENGTH)}
        </AppText>
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, fontFamily, radius, spacing, touch }) => ({
  wrap: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  chips: { gap: spacing.sm, paddingVertical: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  input: {
    flex: 1,
    minHeight: touch.minSize,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
    color: colors.textStrong,
    fontFamily: fontFamily.body,
    fontSize: 16,
    textAlignVertical: 'top',
  },
}));
