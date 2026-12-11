import { knowledgeBase, type KnowledgeEntry } from '../knowledge';
import type { AssistantAudience, AssistantBrain, BrainContext, BrainResult } from '../types';

import { detectLiveIntent, runLiveIntent } from './liveIntents';
import { fallbackResult, matchKnowledge } from './match';
import { cleanText } from './normalize';
import { checkSafety, MEDICAL_NOTE, safetyResult } from './safety';

export type SmallTalkId = 'smallTalk.greeting' | 'smallTalk.thanks' | 'smallTalk.bye' | 'smallTalk.whoAreYou' | 'smallTalk.howAreYou';

const GREETING = /^(hi|hii|hello|helo|hey|heya|hai|yo|ayubowan|vanakkam|good (morning|afternoon|evening|day)|hi there|hello there|hey there)$/;
const THANKS = /^(thanks|thank you|thank you so much|thanks a lot|thx|ty|tnx|many thanks|sthuthi|bohoma sthuthi|isthuthi|ok thanks|okay thanks|great thanks|nice|great|ok|okay|cool)$/;
const BYE = /^(bye|bye bye|goodbye|good bye|see you|see ya|ok bye|okay bye|good night|gn|cya|thats all|that is all)$/;
const WHO = /^(who are you|what are you|whats your name|what is your name|your name|who r you|are you a (bot|robot|human|person|real person|doctor)|are you human|are you real|oyage nama mokakda|oya kauda|introduce yourself)$/;
const HOW_ARE_YOU = /^(how are you|how are you doing|hows it going|how r you|kohomada|oyata kohomada|how do you do)$/;

/** Whole-message small talk only ("hi, how do I book" goes on to the real question). */
export function detectSmallTalk(input: string, assistantName: string): SmallTalkId | null {
  const name = cleanText(assistantName);
  let s = cleanText(input);
  if (name) s = s.replace(new RegExp(`(^| )${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( |$)`, 'g'), ' ').trim();
  s = s.replace(/\b(please|pls)\b/g, '').replace(/\s+/g, ' ').trim();
  if (!s) return name ? 'smallTalk.greeting' : null;
  if (GREETING.test(s)) return 'smallTalk.greeting';
  if (THANKS.test(s)) return 'smallTalk.thanks';
  if (BYE.test(s)) return 'smallTalk.bye';
  if (WHO.test(s)) return 'smallTalk.whoAreYou';
  if (HOW_ARE_YOU.test(s)) return 'smallTalk.howAreYou';
  return null;
}

const STARTER_TOPICS: Readonly<Record<AssistantAudience, readonly string[]>> = {
  signedOut: ['Choose hospital', 'How do I sign in?', 'What is AyuCare?'],
  patient: ['Book appointment', 'My next appointment', 'My queue'],
  doctor: ["Today's summary", 'Call next patient', 'My schedule'],
};

function smallTalkResult(id: SmallTalkId, ctx: BrainContext): BrainResult {
  const name = ctx.assistantName;
  const chips = [...STARTER_TOPICS[ctx.audience]];
  const intent = { type: 'smallTalk' as const, id, confidence: 1 };
  switch (id) {
    case 'smallTalk.greeting':
      return { text: `Hi! I'm ${name}. Ask me about appointments, your queue, or how to use the app.`, kind: 'text', intent, chips };
    case 'smallTalk.thanks':
      return { text: "You're welcome! Anything else I can help with?", kind: 'text', intent };
    case 'smallTalk.bye':
      return { text: 'Goodbye! Tap me any time you need help with AyuCare.', kind: 'text', intent };
    case 'smallTalk.howAreYou':
      return { text: `I'm doing well, thank you! I'm ${name}. How can I help you with AyuCare?`, kind: 'text', intent, chips };
    case 'smallTalk.whoAreYou':
    default:
      return {
        text:
          `I'm ${name}, your AyuCare helper. I answer questions about using this app and can show your own appointments and queue. ` +
          "I'm not a doctor and can't give medical advice. You can rename me from the chat menu.",
        kind: 'text',
        intent,
        chips,
      };
  }
}

const BOOKING_ENTRY_IDS = new Set(['book-appointment', 'book-signed-out', 'choose-doctor-date-time', 'search']);

/**
 * The default, free, offline brain. Order: safety → small talk → live data → knowledge → fallback.
 * Never logs or stores the message text.
 */
export class LocalBrain implements AssistantBrain {
  constructor(private readonly entries: readonly KnowledgeEntry[] = knowledgeBase) {}

  async reply(input: string, context: BrainContext): Promise<BrainResult> {
    const text = input.trim();
    if (!text) return fallbackResult(context.audience, 0, this.entries);

    const safety = checkSafety(text, context.audience);
    if (safety && safety.kind !== 'bookingWithSymptom') return safetyResult(safety.kind, context.audience);

    if (!safety) {
      const small = detectSmallTalk(text, context.assistantName);
      if (small) return smallTalkResult(small, context);

      const live = detectLiveIntent(text, context.audience);
      if (live) return runLiveIntent(live, { input: text, audience: context.audience, live: context.live });
    }

    const result = matchKnowledge(text, context.audience, this.entries);
    if (safety?.kind === 'bookingWithSymptom') {
      if (result.intent.type === 'knowledge' && BOOKING_ENTRY_IDS.has(result.intent.id)) {
        return { ...result, text: `${result.text}\n\n${MEDICAL_NOTE}` };
      }
      // Not clearly about booking: be safe and give the medical reply.
      return safetyResult('medical', context.audience);
    }
    return result;
  }
}

/** Shared default instance. */
export const localBrain = new LocalBrain();
