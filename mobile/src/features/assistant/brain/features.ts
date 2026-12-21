import { queryKeys } from '@/api/queryKeys';
import type { BranchFeature, BranchFeatures } from '@/types';

import type { KnowledgeEntry } from '../knowledge';
import type { BrainContext, BrainResult, LiveDataContext } from '../types';

import { loadLive } from './liveIntents';
import { matchKnowledge, MATCH_THRESHOLD, rankEntries } from './match';

/** What the selected hospital offers, from saved data only when `ask` is false; `null` when that is not known (no hospital, no answer, nothing saved). */
async function offeredFeatures(live: LiveDataContext | undefined, ask: boolean): Promise<BranchFeatures | null> {
  const branch = live?.branch;
  const hospital = live?.api.hospital;
  if (!live || !branch || !hospital) return null;
  const info = await loadLive({ ...live, online: live.online && ask }, queryKeys.hospital.info(branch.id), () =>
    hospital.getBranchInfo(branch),
  );
  return info.ok ? info.data.features : null;
}

function notOffered(feature: BranchFeature, title: string, branchName: string): BrainResult {
  return {
    text: `${title}: ${branchName} does not offer this in the app. Please ask at the hospital.`,
    kind: 'text',
    intent: { type: 'fallback', id: `feature-off.${feature}`, confidence: 0 },
  };
}

/**
 * Knowledge answer without the topics that the selected hospital has switched off. The hospital is only
 * asked when the answer or one of its suggestions is about such a topic.
 */
export async function matchOffered(input: string, context: BrainContext, entries: readonly KnowledgeEntry[]): Promise<BrainResult> {
  const result = matchKnowledge(input, context.audience, entries);
  const shown = new Set([...result.intent.id.split('|'), ...(result.chips ?? [])]);
  if (!entries.some((e) => e.feature && (shown.has(e.id) || shown.has(e.title)))) return result;

  // Before sign-in the answer comes at once, as it always did: the hospital is not asked.
  const features = await offeredFeatures(context.live, context.audience === 'patient');
  if (!features) return result;
  const isOffered = (e: KnowledgeEntry) => !e.feature || features[e.feature];
  const [top] = rankEntries(input, context.audience, entries);
  if (top?.entry.feature && top.score >= MATCH_THRESHOLD && !isOffered(top.entry)) {
    return notOffered(top.entry.feature, top.entry.title, context.live?.branch?.name ?? '');
  }
  return matchKnowledge(input, context.audience, entries.filter(isOffered));
}
