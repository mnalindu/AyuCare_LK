import { z } from 'zod';

import { apiFetch } from '@/api/client';
import type { Branch } from '@/types';

import { APP_ROUTES } from '../knowledge';
import type { AssistantAudience, AssistantBrain, BrainContext, BrainResult, ChatMessage } from '../types';

import { localBrain } from './LocalBrain';
import { checkSafety, safetyResult } from './safety';

/**
 * Optional AI mode (off by default). Would call the branch backend `POST /assistant/chat`; the LLM key
 * lives on the server, never in the app. Safety always runs locally first, and any problem falls back
 * to the local brain, so the app keeps working offline and for free.
 */
export function isRemoteEnabled(env: string | undefined = process.env.EXPO_PUBLIC_ASSISTANT_REMOTE): boolean {
  return env === 'true';
}

export type RemoteChatRequest = {
  message: string;
  /** Last 6 messages, text and role only. */
  history: { role: ChatMessage['role']; text: string }[];
  audience: AssistantAudience;
  branchId: string | null;
};

const RemoteActionSchema = z.object({
  label: z.string().min(1),
  /** Only real app screens; anything else is rejected and the local brain answers. */
  route: z.string().refine((r) => (APP_ROUTES as readonly string[]).includes(r)),
  params: z.record(z.string(), z.string()).optional(),
});

export const RemoteReplySchema = z.object({
  text: z.string().min(1).max(4000),
  actions: z.array(RemoteActionSchema).max(4).optional(),
  chips: z.array(z.string().min(1).max(80)).max(4).optional(),
});
export type RemoteReply = z.infer<typeof RemoteReplySchema>;

export type RemoteTransport = (request: RemoteChatRequest, branch: Branch | null) => Promise<RemoteReply>;

/** Default transport: the app's own HTTP client (selected branch URL, user's token, timeout, schema check). */
export const defaultRemoteTransport: RemoteTransport = (request, branch) =>
  apiFetch('/assistant/chat', { method: 'POST', body: request, schema: RemoteReplySchema, branch });

export const REMOTE_HISTORY_LIMIT = 6;

export type RemoteBrainOptions = {
  enabled?: boolean;
  transport?: RemoteTransport;
  fallback?: AssistantBrain;
};

export class RemoteBrain implements AssistantBrain {
  private readonly enabled: boolean;
  private readonly transport: RemoteTransport;
  private readonly fallback: AssistantBrain;

  constructor(options: RemoteBrainOptions = {}) {
    this.enabled = options.enabled ?? isRemoteEnabled();
    this.transport = options.transport ?? defaultRemoteTransport;
    this.fallback = options.fallback ?? localBrain;
  }

  async reply(input: string, context: BrainContext): Promise<BrainResult> {
    const safety = checkSafety(input, context.audience);
    if (safety && safety.kind !== 'bookingWithSymptom') return safetyResult(safety.kind, context.audience);
    if (!this.enabled || context.live?.online === false) return this.fallback.reply(input, context);

    try {
      const reply = await this.transport(
        {
          message: input.trim(),
          history: context.history.slice(-REMOTE_HISTORY_LIMIT).map((m) => ({ role: m.role, text: m.text })),
          audience: context.audience,
          branchId: context.branchId,
        },
        context.live?.branch ?? null,
      );
      const parsed = RemoteReplySchema.parse(reply);
      return {
        text: parsed.text,
        kind: 'text',
        intent: { type: 'knowledge', id: 'remote', confidence: 1 },
        ...(parsed.actions?.length ? { actions: parsed.actions } : {}),
        ...(parsed.chips?.length ? { chips: parsed.chips } : {}),
      };
    } catch {
      return this.fallback.reply(input, context);
    }
  }
}
