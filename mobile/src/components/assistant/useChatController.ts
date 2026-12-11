import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { api } from '@/api';
import { isRemoteEnabled, localBrain, RemoteBrain } from '@/features/assistant/brain';
import { useAssistant } from '@/features/assistant/store';
import { assistantStrings } from '@/features/assistant/strings';
import type { AssistantBrain, BrainContext, BrainResult, ChatMessage } from '@/features/assistant/types';
import { useIsOnline } from '@/lib/hooks';
import { useBranch } from '@/session/branch';
import { useSession } from '@/session/session';

/** The typing indicator shows for a natural 400–900 ms (longer only if the answer takes longer). */
export const TYPING_MIN_MS = 400;
export const TYPING_MAX_MS = 900;
export const MESSAGE_MAX_LENGTH = 500;

export function randomTypingDelay(): number {
  return TYPING_MIN_MS + Math.random() * (TYPING_MAX_MS - TYPING_MIN_MS);
}

/** Local brain by default; the remote adapter only when `EXPO_PUBLIC_ASSISTANT_REMOTE=true`. */
export function defaultBrain(): AssistantBrain {
  return isRemoteEnabled() ? new RemoteBrain() : localBrain;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Plain text for screen readers (the emergency number stays in the text). */
function announce(text: string): void {
  AccessibilityInfo.announceForAccessibility(text);
}

export type ChatControllerOptions = {
  brain?: AssistantBrain;
  /** Total typing time in ms; defaults to a random 400–900 ms. */
  typingDelay?: () => number;
};

/**
 * Sends a question to the brain and adds the reply. Builds the brain context from the current
 * session, branch, query cache and connection for every reply. Never logs message text.
 */
export function useChatController({ brain, typingDelay = randomTypingDelay }: ChatControllerOptions = {}) {
  const queryClient = useQueryClient();
  const { status, user } = useSession();
  const { branch } = useBranch();
  const online = useIsOnline();
  const { messages, addMessage, clearChat, isTyping, setTyping, assistantName, audience, branchId } = useAssistant();

  const [defaultInstance] = useState(defaultBrain);
  const activeBrain = brain ?? defaultInstance;

  // Replies that arrive after "Clear chat" or unmount are dropped.
  const generation = useRef(0);
  useEffect(() => {
    const gen = generation;
    return () => {
      gen.current += 1;
    };
  }, []);

  const latest = useRef({ messages, assistantName, audience, branchId, user: status === 'signedIn' ? user : null, branch, online });
  useEffect(() => {
    latest.current = { messages, assistantName, audience, branchId, user: status === 'signedIn' ? user : null, branch, online };
  });

  const addAssistant = useCallback(
    (result: Pick<BrainResult, 'text' | 'kind' | 'actions' | 'chips'>): ChatMessage => {
      const message = addMessage({
        role: 'assistant',
        text: result.text,
        kind: result.kind,
        ...(result.actions?.length ? { actions: result.actions } : {}),
        ...(result.chips?.length ? { chips: result.chips } : {}),
      });
      announce(message.text);
      return message;
    },
    [addMessage],
  );

  const send = useCallback(
    async (raw: string): Promise<void> => {
      const text = raw.trim().slice(0, MESSAGE_MAX_LENGTH);
      if (!text || isTyping) return;
      const ctxNow = latest.current;
      const history = ctxNow.messages;
      addMessage({ role: 'user', text });
      setTyping(true);
      const gen = generation.current;
      const startedAt = Date.now();
      const context: BrainContext = {
        audience: ctxNow.audience,
        assistantName: ctxNow.assistantName,
        branchId: ctxNow.branchId,
        history,
        live: { queryClient, api, user: ctxNow.user, branch: ctxNow.branch, online: ctxNow.online },
      };
      let result: BrainResult;
      try {
        result = await activeBrain.reply(text, context);
      } catch {
        result = {
          text: "I couldn't answer that right now. Please try again.",
          kind: 'text',
          intent: { type: 'fallback', id: 'error', confidence: 0 },
        };
      }
      const remaining = typingDelay() - (Date.now() - startedAt);
      if (remaining > 0) await wait(remaining);
      if (gen !== generation.current) return;
      setTyping(false);
      addAssistant(result);
    },
    [activeBrain, addAssistant, addMessage, isTyping, queryClient, setTyping, typingDelay],
  );

  const clear = useCallback(() => {
    generation.current += 1;
    setTyping(false);
    clearChat();
  }, [clearChat, setTyping]);

  /** Local replies that do not go through the brain (welcome, rename). */
  const say = useCallback((text: string, chips?: readonly string[]) => {
    addAssistant({ text, kind: 'text', ...(chips?.length ? { chips: [...chips] } : {}) });
  }, [addAssistant]);

  return { send, clear, say, starterChips: assistantStrings.starterChips[audience] };
}
