import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, useReducedMotion } from 'react-native-reanimated';

import { AppText, Button, TextField } from '@/components';
import { NAME_MAX_LENGTH, type NameValidation } from '@/features/assistant/persistence';
import { assistantStrings } from '@/features/assistant/strings';
import { createThemedStyles, useTheme } from '@/theme';

const s = assistantStrings.chat;

type InlineSheetProps = { title: string; onDismiss: () => void; children: ReactNode; bottomInset: number; testID?: string };

/** Sheet that rises inside the chat panel (no second modal). Tapping the scrim dismisses it. */
function InlineSheet({ title, onDismiss, children, bottomInset, testID }: InlineSheetProps) {
  const styles = useStyles();
  const { motion, spacing } = useTheme();
  const reduce = useReducedMotion();
  const entering = reduce
    ? FadeIn.duration(motion.duration.fast)
    : SlideInDown.springify().damping(motion.spring.damping).stiffness(motion.spring.stiffness);
  return (
    <View style={styles.layer}>
      <Animated.View entering={FadeIn.duration(motion.duration.fast)} exiting={FadeOut.duration(motion.duration.fast)} style={styles.scrim}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} accessibilityRole="button" accessibilityLabel={s.cancel} />
      </Animated.View>
      <Animated.View entering={entering} style={[styles.sheet, { paddingBottom: bottomInset + spacing.lg }]} accessibilityViewIsModal testID={testID}>
        <View style={styles.handle} />
        <AppText variant="heading" accessibilityRole="header">
          {title}
        </AppText>
        {children}
      </Animated.View>
    </View>
  );
}

export type RenameSheetProps = {
  currentName: string;
  bottomInset: number;
  onSave: (name: string) => NameValidation;
  onDone: (name: string) => void;
  onCancel: () => void;
};

/** Rename with the A1 validation (1–20 letters, spaces, - and '). */
export function RenameSheet({ currentName, bottomInset, onSave, onDone, onCancel }: RenameSheetProps) {
  const styles = useStyles();
  const [value, setValue] = useState(currentName);
  const [error, setError] = useState<string | undefined>(undefined);
  const save = () => {
    const result = onSave(value);
    if (result.ok) onDone(result.name);
    else setError(result.error);
  };
  return (
    <InlineSheet title={s.renameTitle} onDismiss={onCancel} bottomInset={bottomInset} testID="chat-rename-sheet">
      <TextField
        label={s.renameLabel}
        value={value}
        onChangeText={(v) => {
          setValue(v);
          if (error) setError(undefined);
        }}
        error={error}
        helper={s.renameHelper}
        maxLength={NAME_MAX_LENGTH + 10}
        autoCapitalize="words"
        autoCorrect={false}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={save}
        testID="chat-rename-input"
      />
      <View style={styles.actions}>
        <Button label={s.save} onPress={save} testID="chat-rename-save" />
        <Button label={s.cancel} onPress={onCancel} variant="ghost" />
      </View>
    </InlineSheet>
  );
}

export type AboutSheetProps = { name: string; remote: boolean; bottomInset: number; onClose: () => void };

export function AboutSheet({ name, remote, bottomInset, onClose }: AboutSheetProps) {
  const styles = useStyles();
  return (
    <InlineSheet title={s.aboutTitle} onDismiss={onClose} bottomInset={bottomInset} testID="chat-about-sheet">
      <AppText variant="body" color="textMuted">
        {s.aboutBody(name)}
      </AppText>
      <AppText variant="body" color="textMuted">
        {remote ? s.aboutRemote : s.aboutOffline}
      </AppText>
      <View style={styles.actions}>
        <Button label={s.gotIt} onPress={onClose} testID="chat-about-close" />
      </View>
    </InlineSheet>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, elevation }) => ({
  layer: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', zIndex: 5 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.md,
    ...elevation.level3,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong },
  actions: { gap: spacing.sm, marginTop: spacing.xs },
}));
