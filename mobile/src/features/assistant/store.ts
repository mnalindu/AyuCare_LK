import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useBranch } from '@/session/branch';
import { useSession } from '@/session/session';

import {
  DEFAULT_ASSISTANT_NAME,
  capHistory,
  createMessageId,
  historyKey,
  loadAssistantName,
  loadHistory,
  loadIntroSeen,
  removeHistory,
  saveAssistantName,
  saveHistory,
  saveIntroSeen,
  validateAssistantName,
  type NameValidation,
} from './persistence';
import type { AssistantAudience, ChatMessage } from './types';

/** A message to add; `id` and `createdAt` are filled in when missing. */
export type NewChatMessage = Omit<ChatMessage, 'id' | 'createdAt'> & Partial<Pick<ChatMessage, 'id' | 'createdAt'>>;

export type AssistantContextValue = {
  // panel
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  // conversation (belongs to the current branch + user)
  messages: ChatMessage[];
  addMessage: (message: NewChatMessage) => ChatMessage;
  clearChat: () => void;
  /** True once the current context's saved history has been read. */
  historyReady: boolean;
  isTyping: boolean;
  setTyping: (typing: boolean) => void;
  // helper identity
  assistantName: string;
  /** Validates (trim, 1–20 letters/spaces/-/'), saves on success, returns the result with a friendly error. */
  setAssistantName: (raw: string) => NameValidation;
  hasSeenIntro: boolean;
  markIntroSeen: () => void;
  /** True once name and intro flag have been read from storage. */
  settingsReady: boolean;
  // context for chips and the brain
  audience: AssistantAudience;
  branchId: string | null;
};

const NO_MESSAGES: ChatMessage[] = [];

const AssistantContext = createContext<AssistantContextValue | null>(null);

type HistoryState = { key: string | null; messages: ChatMessage[]; hydrated: boolean };

export function audienceFor(status: string, role: string | null | undefined): AssistantAudience {
  if (status !== 'signedIn') return 'signedOut';
  if (role === 'DOCTOR') return 'doctor';
  if (role === 'PATIENT') return 'patient';
  return 'signedOut';
}

export function AssistantProvider({ children }: { children: ReactNode }) {
  const { status, user } = useSession();
  const { branch, ready: branchReady } = useBranch();

  const branchId = branch?.id ?? null;
  const userId = status === 'signedIn' ? (user?.id ?? null) : null;
  // No key until the branch and session are known, so nothing is read from or written to the wrong context.
  const currentKey = branchReady && status !== 'loading' ? historyKey(branchId, userId) : null;
  const audience = audienceFor(status, user?.role);

  const [isOpen, setIsOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [assistantName, setNameState] = useState<string>(DEFAULT_ASSISTANT_NAME);
  const [hasSeenIntro, setHasSeenIntro] = useState(false);
  const [settingsReady, setSettingsReady] = useState(false);
  const [history, setHistory] = useState<HistoryState>({ key: null, messages: [], hydrated: false });

  // Name and intro flag: read once.
  useEffect(() => {
    let active = true;
    Promise.all([loadAssistantName(), loadIntroSeen()])
      .then(([name, seen]) => {
        if (!active) return;
        setNameState(name);
        setHasSeenIntro((prev) => prev || seen);
        setSettingsReady(true);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // History follows the current branch + user. Messages added before the read finished are kept after the saved ones.
  useEffect(() => {
    if (currentKey === null) return;
    let active = true;
    loadHistory(currentKey)
      .then((stored) => {
        if (!active) return;
        setHistory((prev) => {
          if (prev.key === currentKey && prev.hydrated) return prev;
          const pending = prev.key === currentKey ? prev.messages : [];
          return { key: currentKey, messages: capHistory([...stored, ...pending]), hydrated: true };
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [currentKey]);

  // Save after every change of the hydrated history (an empty history removes the key).
  useEffect(() => {
    if (history.key === null || !history.hydrated) return;
    saveHistory(history.key, history.messages).catch(() => undefined);
  }, [history]);

  const sameContext = history.key === currentKey;
  const messages = sameContext ? history.messages : NO_MESSAGES;
  const historyReady = currentKey !== null && sameContext && history.hydrated;

  const addMessage = useCallback(
    (input: NewChatMessage): ChatMessage => {
      const message: ChatMessage = {
        ...input,
        id: input.id ?? createMessageId(),
        createdAt: input.createdAt ?? new Date().toISOString(),
      };
      setHistory((prev) =>
        prev.key === currentKey
          ? { ...prev, messages: capHistory([...prev.messages, message]) }
          : { key: currentKey, messages: [message], hydrated: false },
      );
      return message;
    },
    [currentKey],
  );

  const clearChat = useCallback(() => {
    if (currentKey === null) {
      setHistory({ key: null, messages: [], hydrated: false });
      return;
    }
    // Marked hydrated so a read still in flight cannot bring the cleared messages back.
    setHistory({ key: currentKey, messages: [], hydrated: true });
    removeHistory(currentKey).catch(() => undefined);
  }, [currentKey]);

  const setAssistantName = useCallback((raw: string): NameValidation => {
    const result = validateAssistantName(raw);
    if (result.ok) {
      setNameState(result.name);
      saveAssistantName(result.name).catch(() => undefined);
    }
    return result;
  }, []);

  const markIntroSeen = useCallback(() => {
    setHasSeenIntro(true);
    saveIntroSeen().catch(() => undefined);
  }, []);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => {
    setIsOpen(false);
    setIsTyping(false);
  }, []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);
  const setTyping = useCallback((typing: boolean) => setIsTyping(typing), []);

  const value = useMemo<AssistantContextValue>(
    () => ({
      isOpen,
      open,
      close,
      toggle,
      messages,
      addMessage,
      clearChat,
      historyReady,
      isTyping,
      setTyping,
      assistantName,
      setAssistantName,
      hasSeenIntro,
      markIntroSeen,
      settingsReady,
      audience,
      branchId,
    }),
    [
      isOpen, open, close, toggle, messages, addMessage, clearChat, historyReady, isTyping, setTyping,
      assistantName, setAssistantName, hasSeenIntro, markIntroSeen, settingsReady, audience, branchId,
    ],
  );

  return createElement(AssistantContext.Provider, { value }, children);
}

export function useAssistant(): AssistantContextValue {
  const ctx = useContext(AssistantContext);
  if (!ctx) throw new Error('useAssistant must be used inside AssistantProvider');
  return ctx;
}
