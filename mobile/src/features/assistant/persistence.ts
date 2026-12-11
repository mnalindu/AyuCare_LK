import AsyncStorage from '@react-native-async-storage/async-storage';

import { sanitizeKeyPart } from '@/session/tokenStore';

import { assistantStrings } from './strings';
import type { AssistantAction, ChatMessage, ChatMessageKind } from './types';

/** AsyncStorage keys (not secrets; chat text stays on this phone only). */
export const ASSISTANT_NAME_KEY = 'ayucare.assistant.name';
export const ASSISTANT_INTRO_SEEN_KEY = 'ayucare.assistant.introSeen';
export const ASSISTANT_HISTORY_PREFIX = 'ayucare.assistant.history';

export const DEFAULT_ASSISTANT_NAME = assistantStrings.defaultName;
export const HISTORY_LIMIT = 50;
export const NAME_MAX_LENGTH = 20;
/** Key part used when no branch is selected (same value as `NO_BRANCH_ID`). */
export const NO_BRANCH_KEY_PART = 'none';
export const GUEST_KEY_PART = 'guest';

// ---------- name validation ----------

export type NameValidation = { ok: true; name: string } | { ok: false; error: string };

/** Unicode letters (incl. Sinhala/Tamil with their vowel signs) when supported; ASCII otherwise. */
const NAME_PATTERN: RegExp = (() => {
  try {
    return new RegExp("^[\\p{L}\\p{M} '\\-]+$", 'u');
  } catch {
    return /^[A-Za-z '-]+$/;
  }
})();

/** Trims, then checks 1–20 characters of letters, spaces, `-` and `'`. */
export function validateAssistantName(raw: string): NameValidation {
  const name = raw.trim().replace(/\s+/g, ' ');
  if (name.length === 0) return { ok: false, error: assistantStrings.name.empty };
  if (Array.from(name).length > NAME_MAX_LENGTH) return { ok: false, error: assistantStrings.name.tooLong };
  if (!NAME_PATTERN.test(name) || !/[^\s'-]/.test(name)) return { ok: false, error: assistantStrings.name.invalidChars };
  return { ok: true, name };
}

// ---------- history ----------

/** Keeps only the newest `limit` messages (oldest first). */
export function capHistory<T>(messages: readonly T[], limit: number = HISTORY_LIMIT): T[] {
  return messages.length > limit ? messages.slice(messages.length - limit) : [...messages];
}

/** `ayucare.assistant.history.<branchId>.<userId|guest>` */
export function historyKey(branchId: string | null | undefined, userId: string | null | undefined): string {
  const branch = branchId ? sanitizeKeyPart(branchId) : NO_BRANCH_KEY_PART;
  const user = userId ? sanitizeKeyPart(userId) : GUEST_KEY_PART;
  return `${ASSISTANT_HISTORY_PREFIX}.${branch}.${user}`;
}

let idCounter = 0;

export function createMessageId(): string {
  idCounter = (idCounter + 1) % 1_000_000;
  return `${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const KINDS: readonly ChatMessageKind[] = ['text', 'card', 'safety', 'fallback'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseAction(value: unknown): AssistantAction | null {
  if (!isRecord(value) || typeof value.label !== 'string' || typeof value.route !== 'string') return null;
  const action: AssistantAction = { label: value.label, route: value.route };
  if (isRecord(value.params)) {
    const params: Record<string, string> = {};
    for (const [k, v] of Object.entries(value.params)) if (typeof v === 'string') params[k] = v;
    action.params = params;
  }
  return action;
}

function parseMessage(value: unknown): ChatMessage | null {
  if (!isRecord(value)) return null;
  const { id, role, text, createdAt } = value;
  if (typeof id !== 'string' || typeof text !== 'string' || typeof createdAt !== 'string') return null;
  if (role !== 'user' && role !== 'assistant') return null;
  const message: ChatMessage = { id, role, text, createdAt };
  if (Array.isArray(value.actions)) {
    const actions = value.actions.map(parseAction).filter((a): a is AssistantAction => a !== null);
    if (actions.length > 0) message.actions = actions;
  }
  if (Array.isArray(value.chips)) {
    const chips = value.chips.filter((c): c is string => typeof c === 'string');
    if (chips.length > 0) message.chips = chips;
  }
  if (typeof value.kind === 'string' && (KINDS as readonly string[]).includes(value.kind)) {
    message.kind = value.kind as ChatMessageKind;
  }
  return message;
}

/** Parses stored history; anything malformed is dropped, never thrown. */
export function parseHistory(raw: string | null): ChatMessage[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return capHistory(data.map(parseMessage).filter((m): m is ChatMessage => m !== null));
  } catch {
    return [];
  }
}

// ---------- storage (every call guarded; failures keep the in-memory state) ----------

export async function loadAssistantName(): Promise<string> {
  try {
    const raw = await AsyncStorage.getItem(ASSISTANT_NAME_KEY);
    if (raw === null) return DEFAULT_ASSISTANT_NAME;
    const result = validateAssistantName(raw);
    return result.ok ? result.name : DEFAULT_ASSISTANT_NAME;
  } catch {
    return DEFAULT_ASSISTANT_NAME;
  }
}

export async function saveAssistantName(name: string): Promise<void> {
  try {
    await AsyncStorage.setItem(ASSISTANT_NAME_KEY, name);
  } catch {
    // Kept in memory for this run.
  }
}

export async function loadIntroSeen(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ASSISTANT_INTRO_SEEN_KEY)) === 'true';
  } catch {
    return false;
  }
}

export async function saveIntroSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(ASSISTANT_INTRO_SEEN_KEY, 'true');
  } catch {
    // Kept in memory for this run.
  }
}

export async function loadHistory(key: string): Promise<ChatMessage[]> {
  try {
    return parseHistory(await AsyncStorage.getItem(key));
  } catch {
    return [];
  }
}

/** Saves the newest 50 messages; an empty list removes the key. */
export async function saveHistory(key: string, messages: readonly ChatMessage[]): Promise<void> {
  try {
    if (messages.length === 0) await AsyncStorage.removeItem(key);
    else await AsyncStorage.setItem(key, JSON.stringify(capHistory(messages)));
  } catch {
    // Kept in memory for this run.
  }
}

export async function removeHistory(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // Nothing saved.
  }
}
