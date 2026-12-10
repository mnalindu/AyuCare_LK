import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, SlideInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { createThemedStyles, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';

export type ConfirmSheetProps = {
  visible: boolean;
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
};

/** Bottom sheet that confirms an action (always used for destructive ones). */
export function ConfirmSheet({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel = t('common.cancel'),
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
  children,
}: ConfirmSheetProps) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { motion } = useTheme();
  const reduce = useReducedMotion();
  // The backdrop fades with the modal; the sheet rises on a spring (a short fade with reduce motion).
  const entering = reduce
    ? FadeIn.duration(motion.duration.fast)
    : SlideInDown.springify().damping(motion.spring.damping).stiffness(motion.spring.stiffness);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={loading ? undefined : onCancel} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
        <Pressable
          style={styles.backdrop}
          onPress={loading ? undefined : onCancel}
          accessibilityRole="button"
          accessibilityLabel={cancelLabel}
        />
        <Animated.View
          entering={entering}
          style={[styles.sheet, { paddingBottom: spacing.lg + insets.bottom }]}
          accessibilityViewIsModal
          accessibilityRole="alert"
        >
          <View style={styles.handle} />
          <AppText variant="heading" accessibilityRole="header">
            {title}
          </AppText>
          {body ? (
            <AppText variant="body" color="textMuted">
              {body}
            </AppText>
          ) : null}
          {children}
          <View style={styles.actions}>
            <Button
              label={confirmLabel}
              onPress={onConfirm}
              variant={destructive ? 'destructive' : 'primary'}
              loading={loading}
              testID="confirm-sheet-confirm"
            />
            <Button label={cancelLabel} onPress={onCancel} variant="ghost" disabled={loading} />
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing: sp, elevation }) => ({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: sp.xl,
    paddingTop: sp.md,
    gap: sp.md,
    ...elevation.level3,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong },
  actions: { gap: sp.sm, marginTop: sp.sm },
}));
