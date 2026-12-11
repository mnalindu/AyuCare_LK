import { knowledgeBase, type KnowledgeEntry } from '../knowledge';
import type { AssistantAudience, BrainResult } from '../types';

import { levenshtein, tokenize, type Token } from './normalize';

/** Score weights (see `scoreEntry`). */
export const MATCH_WEIGHTS = { keyword: 0.45, synonym: 0.3, example: 0.35 } as const;
/** Below this the brain does not answer from knowledge; it shows the fallback. */
export const MATCH_THRESHOLD = 0.3;
/** When the top two entries are closer than this, the brain asks which one was meant. */
export const CLARIFY_MARGIN = 0.03;
/** Minimum score when the question equals a synonym or example phrase. */
export const EXACT_PHRASE_SCORE = 0.6;
/** Typo tolerance: Levenshtein ≤ 1 for words of at least this many letters. */
export const TYPO_MIN_LENGTH = 5;

type Prepared = {
  entry: KnowledgeEntry;
  keywords: string[];
  synonyms: string[][];
  examples: string[][];
  vocab: string[];
};

export type ScoredEntry = { entry: KnowledgeEntry; score: number };

const stems = (text: string): string[] => tokenize(text).map((t) => t.stem);

function prepare(entry: KnowledgeEntry): Prepared {
  const keywords = Array.from(new Set(entry.keywords.flatMap(stems)));
  const synonyms = entry.synonyms.map(stems).filter((s) => s.length > 0);
  const examples = entry.examples.map(stems).filter((s) => s.length > 0);
  const vocab = Array.from(new Set([...keywords, ...synonyms.flat(), ...examples.flat(), ...stems(entry.title)]));
  return { entry, keywords, synonyms, examples, vocab };
}

const cache = new WeakMap<readonly KnowledgeEntry[], Prepared[]>();

function prepared(entries: readonly KnowledgeEntry[]): Prepared[] {
  const hit = cache.get(entries);
  if (hit) return hit;
  const list = entries.map(prepare);
  cache.set(entries, list);
  return list;
}

/** Same stem, or a one-letter typo in a word of 5+ letters. */
export function tokenMatches(q: Token, stemmed: string): boolean {
  if (q.stem === stemmed) return true;
  if (q.raw.length < TYPO_MIN_LENGTH || stemmed.length < TYPO_MIN_LENGTH - 1) return false;
  return levenshtein(q.stem, stemmed, 1) <= 1;
}

const matchesAny = (q: Token, list: readonly string[]): boolean => list.some((s) => tokenMatches(q, s));

/** Jaccard similarity of the question tokens and one example (typo-tolerant intersection). */
function jaccard(query: readonly Token[], example: readonly string[]): number {
  const inter = query.filter((q) => matchesAny(q, example)).length;
  const union = query.length + example.length - inter;
  return union === 0 ? 0 : inter / union;
}

/**
 * 0..1 score:
 * - keyword: share of question words that are entry keywords (2 hits = full, 1 for a one-word question),
 * - synonym: a whole synonym phrase is in the question (multi-word phrases count more),
 * - example: best Jaccard overlap with an example question,
 * then scaled by how much of the question the entry's vocabulary covers (unknown words lower it).
 * A question that is exactly one of the entry's phrases scores at least `EXACT_PHRASE_SCORE`.
 */
function scoreEntry(query: readonly Token[], p: Prepared): number {
  if (query.length === 0) return 0;
  const kwHits = query.filter((q) => matchesAny(q, p.keywords)).length;
  const keyword = Math.min(1, kwHits / Math.min(query.length, 2));
  let synonym = 0;
  for (const phrase of p.synonyms) {
    if (phrase.every((s) => query.some((q) => tokenMatches(q, s)))) {
      synonym = Math.max(synonym, phrase.length >= 2 ? 1 : 0.6);
    }
  }
  let example = 0;
  for (const ex of p.examples) example = Math.max(example, jaccard(query, ex));
  const coverage = query.filter((q) => matchesAny(q, p.vocab)).length / query.length;
  const raw = MATCH_WEIGHTS.keyword * keyword + MATCH_WEIGHTS.synonym * synonym + MATCH_WEIGHTS.example * example;
  const scaled = raw * (0.25 + 0.75 * coverage);
  // The whole question is one of the entry's synonyms or examples (e.g. "parakku wenawa"): a confident match.
  const exact = [...p.synonyms, ...p.examples].some(
    (phrase) => phrase.length === query.length && query.every((q) => phrase.some((s) => tokenMatches(q, s))),
  );
  return Math.min(1, exact ? Math.max(scaled, EXACT_PHRASE_SCORE) : scaled);
}

export function isForAudience(entry: KnowledgeEntry, audience: AssistantAudience): boolean {
  return entry.audience === 'everyone' || entry.audience === audience;
}

/** All entries for this audience, best first. */
export function rankEntries(
  input: string,
  audience: AssistantAudience,
  entries: readonly KnowledgeEntry[] = knowledgeBase,
): ScoredEntry[] {
  const query = tokenize(input);
  return prepared(entries)
    .filter((p) => isForAudience(p.entry, audience))
    .map((p) => ({ entry: p.entry, score: scoreEntry(query, p) }))
    .sort((a, b) => b.score - a.score);
}

/** Suggested topics when the brain is not sure (3–4 chips per audience). */
export const FALLBACK_TOPICS: Readonly<Record<AssistantAudience, readonly string[]>> = {
  signedOut: ['choose-hospital', 'sign-in', 'create-account', 'what-is-ayucare'],
  patient: ['book-appointment', 'view-appointments', 'queue-number', 'switch-hospital'],
  doctor: ['doctor-today', 'doctor-call-next', 'doctor-schedule', 'doctor-profile'],
};

function titleOf(id: string, entries: readonly KnowledgeEntry[]): string | null {
  return entries.find((e) => e.id === id)?.title ?? null;
}

function listJoin(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} or ${items[items.length - 1] ?? ''}`;
}

export function fallbackResult(
  audience: AssistantAudience,
  confidence = 0,
  entries: readonly KnowledgeEntry[] = knowledgeBase,
): BrainResult {
  const chips = FALLBACK_TOPICS[audience].map((id) => titleOf(id, entries)).filter((t): t is string => t !== null);
  return {
    text: `I'm not sure about that. You can ask me about ${listJoin(chips.map((c) => c.toLowerCase()))}.`,
    kind: 'fallback',
    intent: { type: 'fallback', id: 'fallback', confidence },
    chips,
  };
}

/** A knowledge entry as a reply: its answer, its buttons, and related topics (same audience) as chips. */
export function entryResult(
  entry: KnowledgeEntry,
  audience: AssistantAudience,
  confidence: number,
  entries: readonly KnowledgeEntry[] = knowledgeBase,
): BrainResult {
  const chips = (entry.related ?? [])
    .map((id) => entries.find((e) => e.id === id))
    .filter((e): e is KnowledgeEntry => e !== undefined && isForAudience(e, audience))
    .slice(0, 3)
    .map((e) => e.title);
  return {
    text: entry.answer,
    kind: 'text',
    intent: { type: 'knowledge', id: entry.id, confidence },
    ...(entry.actions?.length ? { actions: entry.actions.map((a) => ({ ...a })) } : {}),
    ...(chips.length ? { chips } : {}),
  };
}

/**
 * Knowledge match: best entry above the threshold, a clarifying question when the top two are too close,
 * otherwise the fallback. Never returns a low-confidence answer as if certain.
 */
export function matchKnowledge(
  input: string,
  audience: AssistantAudience,
  entries: readonly KnowledgeEntry[] = knowledgeBase,
): BrainResult {
  const [top, second] = rankEntries(input, audience, entries);
  if (!top || top.score < MATCH_THRESHOLD) return fallbackResult(audience, top?.score ?? 0, entries);
  if (second && second.score >= MATCH_THRESHOLD && top.score - second.score < CLARIFY_MARGIN) {
    return {
      text: `Do you mean "${top.entry.title}" or "${second.entry.title}"?`,
      kind: 'text',
      intent: { type: 'clarify', id: `${top.entry.id}|${second.entry.id}`, confidence: top.score },
      chips: [top.entry.title, second.entry.title],
    };
  }
  return entryResult(top.entry, audience, top.score, entries);
}
