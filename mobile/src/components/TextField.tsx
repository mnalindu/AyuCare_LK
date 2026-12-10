import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { t } from '@/i18n';
import { colors, fontFamily, radius, spacing, touch } from '@/theme';

import { AppText } from './AppText';

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  helper?: string;
  /** Password field with a show/hide toggle. */
  secure?: boolean;
  optional?: boolean;
};

export function TextField({ label, error, helper, secure = false, optional = false, multiline, ...inputProps }: TextFieldProps) {
  const [hidden, setHidden] = useState(secure);
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.primary : colors.borderStrong;

  return (
    <View style={styles.wrap}>
      <AppText variant="label" color="textStrong" style={styles.label}>
        {label}
        {optional ? <AppText variant="caption" color="textMuted">{`  ${t('common.optional')}`}</AppText> : null}
      </AppText>
      <View style={[styles.inputRow, { borderColor }, multiline ? styles.multilineRow : null]}>
        <TextInput
          {...inputProps}
          multiline={multiline}
          secureTextEntry={secure && hidden}
          accessibilityLabel={label}
          accessibilityHint={error ?? helper}
          placeholderTextColor={colors.textMuted}
          maxFontSizeMultiplier={1.6}
          onFocus={(e) => {
            setFocused(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            inputProps.onBlur?.(e);
          }}
          style={[styles.input, multiline ? styles.multiline : null]}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? t('auth.showPassword') : t('auth.hidePassword')}
            style={styles.toggle}
            hitSlop={8}
          >
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="caption" color="textMuted">
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  label: { marginBottom: spacing.xxs },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touch.minSize,
    borderWidth: 1,
    borderRadius: radius.input,
    backgroundColor: colors.surface,
  },
  multilineRow: { alignItems: 'flex-start' },
  input: {
    flex: 1,
    minHeight: touch.minSize,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontFamily: fontFamily.body,
    fontSize: 16,
    color: colors.textStrong,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top', paddingTop: spacing.md },
  toggle: { width: touch.minSize, height: touch.minSize, alignItems: 'center', justifyContent: 'center' },
});
