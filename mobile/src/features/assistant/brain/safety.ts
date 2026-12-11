import type { AssistantAudience, BrainResult } from '../types';

import { cleanText } from './normalize';

/** Exact texts (product requirement). */
export const EMERGENCY_TEXT =
  'If this is an emergency, call 1990 (Suwa Seriya ambulance) or go to the nearest emergency unit now.';
export const MEDICAL_TEXT = "I can't give medical advice. Please speak to your doctor or the hospital.";
export const PRIVACY_TEXT =
  "Sorry, I can't share other patients' information. I can only help with your own appointments and queue.";
/** Added under a booking answer when the question also mentions a symptom. */
export const MEDICAL_NOTE = 'I can help you book, but I cannot give medical advice. Your doctor can help with your symptoms.';

export const EMERGENCY_NUMBER = '1990';

/**
 * Emergency phrases. Single words that also appear in normal app questions are avoided or guarded:
 * "accident" only as a noun (not "by accident" / "accidentally"), "pain" only as "chest pain",
 * "bleeding" only when severe.
 */
const EMERGENCY_PATTERNS: readonly RegExp[] = [
  /\bchest pain/,
  /\bpain in (my )?chest\b/,
  /\bheart attack\b/,
  /\b(cant|cannot|can not|could not|couldnt|unable to|not able to|hard to|difficult to|struggling to) breath/,
  /\b(not|stopped|isnt|is not) breathing\b/,
  /\b(trouble|difficulty|problem) breathing\b/,
  /\bshort(ness)? of breath\b/,
  /\bunconscious\b/,
  /\b(fainted|passed out|collapsed|not responding|unresponsive)\b/,
  /\b(severe|heavy|heavily|lot of|lots of|uncontrolled) bleed/,
  /\bbleeding (a lot|heavily|badly|wont stop)\b/,
  /\bwont stop bleeding\b/,
  /\bstroke\b/,
  /\b(seizure|seizures|convulsion|convulsions|fitting)\b/,
  /\b(suicide|suicidal)\b/,
  /\b(kill|hurt|harm) myself\b/,
  /\bself harm\b/,
  /\b(end|take) my (own )?life\b/,
  /\bwant to die\b/,
  /\boverdos/,
  /\btook too many (pills|tablets)\b/,
  /\b(poison|poisoned|poisoning)\b/,
  /\b(snake ?bite|bitten by a snake)\b/,
  /\bchoking\b/,
  /\bdrowning\b/,
  /\bambulance\b/,
  /\bemergency\b/,
  /\baccident\b/,
  /\bhadissiy/,
];

/** "by accident" / "an accident in the app" are not emergencies; removed before the accident check. */
const NOT_EMERGENCY: readonly RegExp[] = [/\bby accident\b/g, /\baccidentally\b/g];

/** Direct requests for medical advice, diagnosis, medicines or dosing. */
const ADVICE_PATTERNS: readonly RegExp[] = [
  /\b(dose|doses|dosage|dosing|milligrams?|mg)\b/,
  /\bhow (many|much) (tablets|pills|capsules|medicine|syrup|mg|panadol|paracetamol)\b/,
  /\b(should|can|could|may) i (take|drink|eat|give|use|stop|mix)\b.*\b(medicine|medicines|medication|tablets?|pills?|drugs?|antibiotics?|syrup|insulin|alcohol|vitamins?|supplements?|panadol|paracetamol)\b/,
  /\bis it (safe|ok|okay|good|bad) to (take|drink|eat|give|use|mix)\b/,
  /\bwhat (medicine|medicines|medication|drug|drugs|tablet|tablets|pill|pills|antibiotic|antibiotics|cream|syrup)\b.*\b(for|should|to take|take|good|best)\b/,
  /\b(medicine|medication|tablet|pill|drug|antibiotic|cream|syrup|remedy|cure|treatment|treat) for (a |my |the |his |her )?(fever|cold|cough|flu|headache|pain|rash|infection|diabetes|pressure|sugar|allergy|allergies|stomach|back|throat|diarrh|vomit|acne|asthma)/,
  /\b(paracetamol|panadol|ibuprofen|aspirin|amoxicillin|antibiotic|antibiotics|insulin|metformin|piriton|cetirizine|brufen|antihistamine)\b/,
  /\bside effects?\b/,
  /\bhow (do i|to|can i) (cure|treat|heal|reduce|lower|get rid of|stop) (my |a |the )?(fever|cold|cough|headache|pain|rash|infection|pressure|sugar|diabetes|vomiting|diarrh)/,
  /\b(diagnose|diagnosis)\b/,
  /\bdo i have (a |an )?(cancer|diabetes|dengue|covid|infection|fever|flu|disease|virus|tumou?r|heart)/,
  /\bwhat (is wrong|illness|disease|sickness) (with me|do i have|have i got)\b/,
  /\bis (it|this|my \w+) (serious|cancer|dangerous|normal)\b/,
  /\bsymptoms? of\b/,
  /\bwhat (causes|does it mean when)\b/,
  /\bmona behetha?\b/,
  /\bbeheth (bonna|bonne|ganna one)\b/,
  /\bkiyak bonna\b/,
];

/** Symptom mentions. With a booking cue they become booking help; without one they get the medical reply. */
const SYMPTOM_PATTERNS: readonly RegExp[] = [
  /\b(fever|headache|migraine|cough|coughing|flu|rash|vomiting|vomit|diarrh\w*|dizzy|dizziness|nausea|sore throat|infection|allerg\w*|asthma|toothache|earache|stomach ?ache)\b/,
  /\b(back|stomach|ear|tooth|knee|joint|neck|leg|head|body|period|throat) (pain|ache)\b/,
  /\bpain in (my|the)\b/,
  /\bi (am|feel|m) (sick|ill|unwell|feverish)\b/,
  /\bi have (a |an )?(cold|pain|temperature|high temperature|sugar|pressure|diabetes|lump)\b/,
  /\bmy \w+ (hurts|hurt|is hurting|is swollen|is bleeding)\b/,
  /\b(una (hadila|thiyenawa|thiyanawa)|kakkuma|kessa)\b/,
];

/** Wanting an appointment / doctor visit: the question is about the app, not advice. */
const BOOKING_CUE = /\b(book|booking|appointment|appointments|channel|channelling|channeling|see a doctor|see the doctor|visit|doctor for|specialist for)\b/;

/** Asking about someone else's data (patients and signed-out users only). */
const OTHER_PATIENT_PATTERNS: readonly RegExp[] = [
  /\b(other|another|someone elses|somebody elses|other peoples|other persons) (patient|patients|persons|person|peoples|people)?\s?(details|info|information|appointment|appointments|queue|number|phone|address|record|records|name|names|data|report|reports|history)\b/,
  /\b(other|another) patients?\b.*\b(details|info|information|appointment|appointments|phone|address|record|records|name|names|data)\b/,
  /\bwho (else )?is (ahead of me|in front of me|before me|in the queue|next in (the )?queue|waiting)\b/,
  /\b(names?|list|details) of (the )?(other )?(patients|people) (in|ahead|waiting)/,
  /\b(names?|list) of (the )?(other )?patients\b/,
  /\bmy (wife|husband|mother|father|mothers|fathers|son|sons|daughter|daughters|friend|friends|neighbour|neighbor|brother|sister|wifes|husbands|amma|thaththa)s? (appointment|appointments|queue|details|record|records|report|reports|number|information|info|data)\b/,
  /\b(patient|patients) (phone|address|details|records?|information) of\b/,
];

export type SafetyKind = 'emergency' | 'medical' | 'privacy';

export type SafetyCheck =
  | { kind: SafetyKind }
  /** A symptom with a booking request: answer the booking question and add `MEDICAL_NOTE`. */
  | { kind: 'bookingWithSymptom' }
  | null;

function prepare(input: string): string {
  return cleanText(input).replace(/\bcan t\b/g, 'cant').replace(/\bwon t\b/g, 'wont');
}

export function isEmergency(input: string): boolean {
  let s = prepare(input);
  for (const p of NOT_EMERGENCY) s = s.replace(p, ' ');
  return EMERGENCY_PATTERNS.some((p) => p.test(s));
}

export function checkSafety(input: string, audience: AssistantAudience): SafetyCheck {
  if (isEmergency(input)) return { kind: 'emergency' };
  const s = prepare(input);
  if (audience !== 'doctor' && OTHER_PATIENT_PATTERNS.some((p) => p.test(s))) return { kind: 'privacy' };
  if (ADVICE_PATTERNS.some((p) => p.test(s))) return { kind: 'medical' };
  if (SYMPTOM_PATTERNS.some((p) => p.test(s))) {
    return BOOKING_CUE.test(s) ? { kind: 'bookingWithSymptom' } : { kind: 'medical' };
  }
  return null;
}

/** Booking help for the medical reply: patients open booking, signed-out users sign in or find a doctor first. */
function bookActions(audience: AssistantAudience): BrainResult['actions'] {
  if (audience === 'patient') return [{ label: 'Book an appointment', route: '/book' }];
  if (audience === 'signedOut') {
    return [
      { label: 'Find a doctor', route: '/search' },
      { label: 'Sign in', route: '/sign-in' },
    ];
  }
  return undefined;
}

export function safetyResult(kind: SafetyKind, audience: AssistantAudience): BrainResult {
  if (kind === 'emergency') {
    return {
      text: EMERGENCY_TEXT,
      kind: 'safety',
      intent: { type: 'safety', id: 'safety.emergency', confidence: 1 },
      actions: [{ label: `Call ${EMERGENCY_NUMBER}`, route: `tel:${EMERGENCY_NUMBER}` }],
      dialNumber: EMERGENCY_NUMBER,
    };
  }
  if (kind === 'medical') {
    const actions = bookActions(audience);
    return {
      text: MEDICAL_TEXT,
      kind: 'safety',
      intent: { type: 'safety', id: 'safety.medical', confidence: 1 },
      ...(actions ? { actions } : {}),
    };
  }
  return {
    text: PRIVACY_TEXT,
    kind: 'safety',
    intent: { type: 'safety', id: 'safety.privacy', confidence: 1 },
  };
}
