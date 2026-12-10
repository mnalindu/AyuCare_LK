import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { typography, useTheme, type TypographyVariant } from '@/theme';

export type AppTextColor =
  | 'textStrong'
  | 'textMuted'
  | 'primary'
  | 'onPrimary'
  | 'onDanger'
  | 'textOnPrimary'
  | 'onImage'
  | 'onInverse'
  | 'accent'
  | 'danger'
  | 'success'
  | 'warning'
  | 'info';

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  color?: AppTextColor;
  align?: TextStyle['textAlign'];
  /** Use tabular figures (queue numbers, times, counts). */
  tabular?: boolean;
};

/** All text goes through this so fonts, sizes, colors and scaling stay consistent. */
export function AppText({ variant = 'body', color = 'textStrong', align, tabular, style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={variant === 'display' ? 1.4 : 1.8}
      {...rest}
      style={[
        typography[variant],
        { color: colors[color] },
        align ? { textAlign: align } : null,
        tabular ? styles.tabular : null,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  tabular: { fontVariant: ['tabular-nums'] },
});
