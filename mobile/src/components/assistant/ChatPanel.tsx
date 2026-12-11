import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmSheet } from '@/components';
import { isRemoteEnabled } from '@/features/assistant/brain';
import { useAssistant } from '@/features/assistant/store';
import { assistantStrings } from '@/features/assistant/strings';
import type { AssistantAction, AssistantBrain } from '@/features/assistant/types';
import { createThemedStyles, useTheme } from '@/theme';

import { ChatComposer } from './ChatComposer';
import { ChatHeader, type ChatMenuItem } from './ChatHeader';
import { MessageBubble, TypingIndicator } from './ChatMessages';
import { AboutSheet, RenameSheet } from './ChatSheets';
import { useChatController } from './useChatController';

const s = assistantStrings.chat;
/** Share of the window height the panel takes on phones. */
export const PANEL_HEIGHT_RATIO = 0.85;
/** Scale the panel starts from (it grows out of the launcher). */
const START_SCALE = 0.08;

export type ChatPanelOrigin = { x: number; y: number };

export type ChatPanelProps = {
  /** Centre of the launcher button in window coordinates; the panel springs from and back into it. */
  origin?: ChatPanelOrigin;
  /** Brain override (tests). Defaults to the local brain, or the remote adapter when enabled. */
  brain?: AssistantBrain;
  /** Typing indicator time override (tests). Defaults to a random 400–900 ms. */
  typingDelay?: () => number;
};

type Sheet = 'none' | 'rename' | 'about';

/**
 * The helper chat. Rendered by the launcher as an overlay sibling, so no app screen is edited.
 * Springs up from the launcher to ~85% of the screen; closes back into it. Android back closes it
 * (or the open menu / sheet first). With reduce motion it simply fades.
 */
export function ChatPanel({ origin, brain, typingDelay }: ChatPanelProps) {
  const styles = useStyles();
  const { motion } = useTheme();
  const reduce = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { isOpen, close, messages, isTyping, historyReady, assistantName, setAssistantName } = useAssistant();
  const { send, clear, say, starterChips } = useChatController({ brain, typingDelay });

  const [mounted, setMounted] = useState(isOpen);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheet, setSheet] = useState<Sheet>('none');
  const [confirmClear, setConfirmClear] = useState(false);

  // ---------- open / close animation ----------
  // Open/close changes adjust local state during render (no effect cascade).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (prevOpen !== isOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setMounted(true);
    } else {
      setMenuOpen(false);
      setSheet('none');
      setConfirmClear(false);
    }
  }

  const progress = useSharedValue(0);
  useEffect(() => {
    if (isOpen) {
      progress.set(reduce ? withTiming(1, { duration: motion.duration.base }) : withSpring(1, motion.spring));
      return;
    }
    progress.set(withTiming(0, { duration: motion.duration.base, easing: motion.easing }));
    const timer = setTimeout(() => setMounted(false), motion.duration.base);
    return () => clearTimeout(timer);
  }, [isOpen, reduce, motion, progress]);

  const panelHeight = Math.round(height * PANEL_HEIGHT_RATIO);
  const fromX = (origin?.x ?? width - motion.enterOffset * 3) - width / 2;
  const fromY = (origin?.y ?? height - motion.enterOffset * 3) - (height - panelHeight / 2);

  const panelStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (reduce) return { opacity: p };
    const rest = 1 - p;
    return {
      opacity: Math.min(1, p * 2),
      transform: [{ translateX: fromX * rest }, { translateY: fromY * rest }, { scale: START_SCALE + (1 - START_SCALE) * p }],
    };
  });
  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  // ---------- Android back ----------
  const latest = useRef({ menuOpen, sheet, confirmClear });
  useEffect(() => {
    latest.current = { menuOpen, sheet, confirmClear };
  });
  useEffect(() => {
    if (!isOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const l = latest.current;
      if (l.confirmClear) setConfirmClear(false);
      else if (l.sheet !== 'none') setSheet('none');
      else if (l.menuOpen) setMenuOpen(false);
      else close();
      return true;
    });
    return () => sub.remove();
  }, [isOpen, close]);

  // ---------- welcome message (first open, and again after Clear chat) ----------
  const welcomed = useRef(false);
  useEffect(() => {
    if (messages.length > 0) {
      welcomed.current = false;
      return;
    }
    if (!isOpen || !historyReady || isTyping || welcomed.current) return;
    welcomed.current = true;
    say(s.welcome(assistantName), starterChips);
  }, [isOpen, historyReady, isTyping, messages.length, say, assistantName, starterChips]);

  // ---------- handlers ----------
  const onAction = useCallback(
    (action: AssistantAction) => {
      if (action.route.startsWith('tel:')) {
        Linking.openURL(action.route).catch(() => undefined);
        return;
      }
      router.push(action.params ? { pathname: action.route, params: action.params } : action.route);
      close();
    },
    [close],
  );

  const onSend = useCallback(
    (text: string) => {
      setMenuOpen(false);
      send(text).catch(() => undefined);
    },
    [send],
  );

  const onMenu = (item: ChatMenuItem) => {
    setMenuOpen(false);
    if (item === 'clear') setConfirmClear(true);
    else setSheet(item);
  };

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;

  if (!mounted) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={isOpen ? 'box-none' : 'none'} testID="chat-panel-layer">
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, scrimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel={s.close} testID="chat-scrim" />
      </Animated.View>
      <Animated.View
        style={[styles.panel, { height: panelHeight }, panelStyle]}
        accessibilityViewIsModal
        accessibilityLabel={s.a11yPanel(assistantName)}
        testID="chat-panel"
      >
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ChatHeader
            name={assistantName}
            menuOpen={menuOpen}
            onToggleMenu={() => setMenuOpen((v) => !v)}
            onMenu={onMenu}
            onClose={close}
          />
          <ScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: !reduce })}
            onScrollBeginDrag={() => setMenuOpen(false)}
            testID="chat-messages"
          >
            {messages.map((m) => (
              <MessageBubble
                key={m.id}
                message={m}
                showChips={m.id === lastAssistantId && !isTyping}
                onAction={onAction}
                onChip={onSend}
                chipsDisabled={isTyping}
              />
            ))}
            {isTyping ? <TypingIndicator name={assistantName} /> : null}
          </ScrollView>
          <ChatComposer chips={starterChips} busy={isTyping} bottomInset={insets.bottom} onSend={onSend} />
        </KeyboardAvoidingView>
        {sheet === 'rename' ? (
          <RenameSheet
            currentName={assistantName}
            bottomInset={insets.bottom}
            onSave={setAssistantName}
            onDone={(name) => {
              setSheet('none');
              say(s.renamed(name));
            }}
            onCancel={() => setSheet('none')}
          />
        ) : null}
        {sheet === 'about' ? (
          <AboutSheet name={assistantName} remote={isRemoteEnabled()} bottomInset={insets.bottom} onClose={() => setSheet('none')} />
        ) : null}
        <ConfirmSheet
          visible={confirmClear}
          title={s.clearTitle}
          body={s.clearBody(assistantName)}
          confirmLabel={s.clearConfirm}
          cancelLabel={s.cancel}
          destructive
          onConfirm={() => {
            setConfirmClear(false);
            clear();
          }}
          onCancel={() => setConfirmClear(false)}
        />
      </Animated.View>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, radius, spacing, elevation }) => ({
  flex: { flex: 1 },
  scrim: { backgroundColor: colors.scrim },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...elevation.level3,
  },
  list: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
}));
