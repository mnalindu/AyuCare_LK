/** Who the assistant is talking to. Decides which help topics and live answers apply. */
export type AssistantAudience = 'signedOut' | 'patient' | 'doctor';

/** A button under an assistant message that opens an existing screen (never changes data itself). */
export type AssistantAction = {
  label: string;
  /** Expo Router path, e.g. `/(patient)/book`. */
  route: string;
  params?: Record<string, string>;
};

export type ChatRole = 'user' | 'assistant';

export type ChatMessageKind = 'text' | 'card' | 'safety' | 'fallback';

export type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
  /** ISO timestamp. */
  createdAt: string;
  actions?: AssistantAction[];
  /** Suggested follow-up questions shown as tappable chips. */
  chips?: string[];
  kind?: ChatMessageKind;
};

/** What the brain recognised. `knowledge` = a help entry; the rest are built-in handlers. */
export type IntentType = 'knowledge' | 'live' | 'smallTalk' | 'safety' | 'clarify' | 'fallback';

export type Intent = {
  type: IntentType;
  /** Knowledge entry id or built-in intent name, e.g. `book-appointment`, `live.nextAppointment`, `safety.emergency`. */
  id: string;
  /** 0..1. Knowledge and fallback results use the matcher score; built-in handlers use 1. */
  confidence: number;
};

/** One reply from a brain (local or remote). Turned into an assistant `ChatMessage` by the chat panel. */
export type BrainResult = {
  text: string;
  kind: ChatMessageKind;
  intent: Intent;
  actions?: AssistantAction[];
  chips?: string[];
  /** Special link for the emergency reply (e.g. `tel:1990`); opened with `Linking.openURL`. */
  dialNumber?: string;
};

/** Context passed to a brain with every question. */
export type BrainContext = {
  audience: AssistantAudience;
  assistantName: string;
  branchId: string | null;
  /** Recent messages, oldest first (no persistence or logging happens in the brain). */
  history: readonly ChatMessage[];
};

export interface AssistantBrain {
  reply(input: string, context: BrainContext): Promise<BrainResult>;
}
