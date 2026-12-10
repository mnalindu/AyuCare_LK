import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { createThemedStyles, useTheme } from '@/theme';

import { AppText } from './AppText';
import { OfflineBanner } from './States';

export type ScreenProps = {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  /** Element shown at the right of the title (e.g. an icon button). */
  headerRight?: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Sticky footer (e.g. primary action) above the safe area. */
  footer?: ReactNode;
  /** Tab screens get top safe area; stack screens with a native header do not. */
  edges?: Edge[];
  testID?: string;
};

/** Safe-area aware page with pull-to-refresh, keyboard avoidance and offline banner. */
export function Screen({
  children,
  title,
  subtitle,
  headerRight,
  scroll = true,
  refreshing = false,
  onRefresh,
  footer,
  edges = ['top', 'left', 'right'],
  testID,
}: ScreenProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const header = (
    <View style={styles.headerBlock}>
      <OfflineBanner />
      {title ? (
        <View style={styles.titleRow}>
          <View style={styles.flex}>
            <AppText variant="title" accessibilityRole="header">
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="body" color="textMuted">
                {subtitle}
              </AppText>
            ) : null}
          </View>
          {headerRight}
        </View>
      ) : null}
    </View>
  );

  const body = scroll ? (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} progressBackgroundColor={colors.surface} />
        ) : undefined
      }
    >
      {header}
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.flex]}>
      {header}
      {children}
    </View>
  );

  return (
    <SafeAreaView style={styles.root} edges={edges} testID={testID}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {body}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(({ colors, spacing }) => ({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: spacing.screen, paddingBottom: spacing.xxxl, gap: spacing.lg },
  headerBlock: { gap: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xs },
  footer: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
}));
