import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { createThemedStyles, useTheme } from '@/theme';

import { AppText } from './AppText';

export type ToastTone = 'success' | 'error' | 'info';
type ToastItem = { id: number; message: string; tone: ToastTone };

type ToastContextValue = { show: (message: string, tone?: ToastTone) => void };

const ToastContext = createContext<ToastContextValue | null>(null);
const DURATION_MS = 3500;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setToast(null);
  }, []);

  const show = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      if (timer.current) clearTimeout(timer.current);
      counter.current += 1;
      setToast({ id: counter.current, message, tone });
      AccessibilityInfo.announceForAccessibility(message);
      if (tone === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      if (tone === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      timer.current = setTimeout(hide, DURATION_MS);
    },
    [hide],
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const value = useMemo(() => ({ show }), [show]);
  const icon = toast?.tone === 'error' ? 'alert-circle' : toast?.tone === 'info' ? 'information-circle' : 'checkmark-circle';
  const iconColor = toast?.tone === 'error' ? colors.danger : toast?.tone === 'info' ? colors.info : colors.success;

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <View pointerEvents="box-none" style={[styles.host, { bottom: insets.bottom + 72 }]}>
          <Pressable
            key={toast.id}
            onPress={hide}
            accessibilityRole="alert"
            accessibilityLabel={toast.message}
            accessibilityHint={t('a11y.closeToast')}
            accessibilityLiveRegion="polite"
            style={styles.toast}
            testID="toast"
          >
            <Ionicons name={icon} size={20} color={iconColor} />
            <AppText variant="label" color="textStrong" style={styles.text}>
              {toast.message}
            </AppText>
          </Pressable>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

const useStyles = createThemedStyles(({ colors, radius, spacing: sp, elevation }) => ({
  host: { position: 'absolute', left: sp.lg, right: sp.lg, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sp.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    paddingHorizontal: sp.lg,
    paddingVertical: sp.md,
    minHeight: 48,
    maxWidth: 520,
    alignSelf: 'stretch',
    ...elevation.level3,
  },
  text: { flex: 1 },
}));
