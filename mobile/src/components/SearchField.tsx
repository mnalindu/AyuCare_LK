import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';

import { t } from '@/i18n';
import { createThemedStyles, useTheme } from '@/theme';

import { AnimatedPressable } from './AnimatedPressable';
import { AppText } from './AppText';

export type SearchFieldProps = Omit<TextInputProps, 'style' | 'value' | 'onChangeText'> & {
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder: string;
  /** Accessible name (defaults to the placeholder). */
  accessibilityLabel?: string;
  /**
   * Renders a tappable field that opens a search screen instead of an input
   * (landing header). The input props are ignored in this mode.
   */
  onPress?: () => void;
  /** Glass background for use over images or glass headers. */
  glass?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Rounded search input with a clear button, or a search "button" when `onPress` is given. */
export function SearchField({
  value = '',
  onChangeText,
  placeholder,
  accessibilityLabel,
  onPress,
  glass = false,
  style,
  testID,
  ...inputProps
}: SearchFieldProps) {
  const styles = useStyles();
  const { colors, scheme, iconSize } = useTheme();
  const label = accessibilityLabel ?? placeholder;
  const frame = [styles.field, glass ? styles.glass : null, style];

  if (onPress) {
    return (
      <AnimatedPressable testID={testID} onPress={onPress} accessibilityRole="search" accessibilityLabel={label} style={frame}>
        <Ionicons name="search" size={iconSize.md} color={colors.textMuted} />
        <AppText variant="body" color="textMuted" numberOfLines={1} style={styles.flex}>
          {placeholder}
        </AppText>
      </AnimatedPressable>
    );
  }

  return (
    <View style={frame} testID={testID}>
      <Ionicons name="search" size={iconSize.md} color={colors.textMuted} />
      <TextInput
        {...inputProps}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={label}
        accessibilityRole="search"
        returnKeyType="search"
        autoCorrect={false}
        keyboardAppearance={scheme}
        selectionColor={colors.primary}
        maxFontSizeMultiplier={1.6}
        style={styles.input}
      />
      {value.length > 0 && onChangeText ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel={t('a11y.clearSearch')}
          hitSlop={8}
          style={styles.clear}
        >
          <Ionicons name="close-circle" size={iconSize.md} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, touch, fontFamily }) => ({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touch.minSize,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  glass: { backgroundColor: colors.glass, borderColor: colors.glassBorder },
  flex: { flex: 1 },
  input: {
    flex: 1,
    minHeight: touch.minSize,
    paddingVertical: spacing.sm,
    fontFamily: fontFamily.body,
    fontSize: 16,
    color: colors.textStrong,
  },
  clear: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
}));
