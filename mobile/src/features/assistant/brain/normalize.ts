/**
 * Text normalisation for the local brain: lowercase, strip punctuation, collapse spaces, join common
 * two-word phrases, map short forms / common typos / Singlish words to one English form, and a small
 * English stemmer. The same steps run on questions and on the knowledge base, so both sides agree.
 */

/** Two-word phrases that mean one thing (run on the cleaned text, before tokenising). */
const PHRASES: readonly [RegExp, string][] = [
  [/\b(sign|log) ?in\b/g, 'signin'],
  [/\b(sign|log) ?(out|off)\b/g, 'signout'],
  [/\bcheck ?in\b/g, 'checkin'],
  [/\bcheck ?ed ?in\b/g, 'checkin'],
  [/\bno ?show\b/g, 'noshow'],
  [/\bsign ?up\b/g, 'register'],
  [/\bdark ?mode\b/g, 'dark mode'],
  [/\btime ?slot\b/g, 'slot'],
  [/\bwhat s\b/g, 'what'],
];

/** Short forms, common typos and spelling variants → one English word. */
const WORD_MAP: Readonly<Record<string, string>> = {
  // short forms
  appt: 'appointment',
  appts: 'appointment',
  apt: 'appointment',
  apointment: 'appointment',
  appoinment: 'appointment',
  appointmnet: 'appointment',
  appointmet: 'appointment',
  dr: 'doctor',
  doc: 'doctor',
  docs: 'doctor',
  doctr: 'doctor',
  docter: 'doctor',
  doctors: 'doctor',
  hosp: 'hospital',
  hospitel: 'hospital',
  que: 'queue',
  qeue: 'queue',
  queu: 'queue',
  cue: 'queue',
  pwd: 'password',
  passwd: 'password',
  pw: 'password',
  pass: 'password',
  num: 'number',
  tmrw: 'tomorrow',
  tmr: 'tomorrow',
  tomoro: 'tomorrow',
  tommorow: 'tomorrow',
  pls: 'please',
  plz: 'please',
  u: 'you',
  ur: 'your',
  r: 'are',
  wat: 'what',
  wht: 'what',
  hw: 'how',
  whr: 'where',
  cant: 'cannot',
  cancle: 'cancel',
  cansel: 'cancel',
  canceled: 'cancelled',
  canceling: 'cancelling',
  reshedule: 'reschedule',
  rescedule: 'reschedule',
  reschedual: 'reschedule',
  logout: 'signout',
  login: 'signin',
  signin: 'signin',
  signup: 'register',
  colour: 'color',
  appearence: 'appearance',
  specialities: 'specialty',
  speciality: 'specialty',
  // Singlish (romanised Sinhala) words seen in chat
  kohomada: 'how',
  kohomda: 'how',
  koheda: 'where',
  kohed: 'where',
  kothanada: 'where',
  mokakda: 'what',
  mokadda: 'what',
  monawada: 'what',
  keeyada: 'how many',
  kiyada: 'how many',
  kiyak: 'how many',
  balanna: 'see',
  balanne: 'see',
  ganna: 'get',
  ganne: 'get',
  maru: 'change',
  mage: 'my',
  mata: 'me',
  oyage: 'your',
  ada: 'today',
  heta: 'tomorrow',
  naha: 'not',
  nehe: 'not',
  bae: 'cannot',
  dosthara: 'doctor',
  dostara: 'doctor',
  thoranna: 'choose',
  thoranne: 'choose',
  hoyanna: 'find',
  welawa: 'time',
  davas: 'date',
  davasakata: 'date',
  amathaka: 'forgot',
  ain: 'cancel',
  nama: 'name',
  beheth: 'medicine',
  behet: 'medicine',
};

/** Words that carry no topic on their own (removed before scoring). Includes Singlish fillers. */
export const STOP_WORDS: ReadonlySet<string> = new Set([
  'a', 'an', 'the', 'i', 'im', 'me', 'my', 'mine', 'we', 'our', 'you', 'your', 'it', 'its', 'this', 'that',
  'these', 'those', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being', 'do', 'does', 'did', 'done',
  'to', 'of', 'in', 'on', 'at', 'for', 'with', 'from', 'by', 'about', 'and', 'or', 'but', 'if', 'so',
  'can', 'could', 'would', 'should', 'will', 'shall', 'may', 'might', 'must', 'have', 'has', 'had',
  'how', 'what', 'where', 'when', 'which', 'who', 'whom', 'why', 'there', 'here', 'please', 'want',
  'wanna', 'need', 'like', 'help', 'tell', 'show', 'get', 'go', 'any', 'some', 'just', 'now', 'then',
  'again', 'also', 'still', 'way', 'one', 'ok', 'okay', 'hi', 'hello', 'hey', 'thanks', 'thank', 'yes',
  'many', 'much', 'up', 'as', 'than', 'into', 'out', 'off', 'all', 'too', 'very', 'really', 'know',
  'use', 'using', 'used',
  // Singlish fillers
  'eka', 'ekak', 'eke', 'ekata', 'ekka', 'kenek', 'karanna', 'karanne', 'karannada', 'da', 'de', 'ne',
  'nam', 'one', 'puluwanda', 'puluwan', 'wenne', 'wenna', 'wenawa', 'gana', 'kiyanne', 'la', 'thiyenne',
  'tiyenne', 'thiyanawa', 'mama', 'api', 'ko', 'kiyala', 'denna', 'danna',
]);

/** Lowercase, unify apostrophes, strip punctuation, collapse spaces, join phrases. */
export function cleanText(input: string): string {
  let s = input
    .toLowerCase()
    .replace(/[‘’ʼ`]/g, "'")
    .replace(/(\w)'(\w)/g, '$1$2') // can't → cant, doctor's → doctors
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  for (const [pattern, replacement] of PHRASES) s = s.replace(pattern, replacement);
  return s.replace(/\s+/g, ' ').trim();
}

function undouble(word: string): string {
  const n = word.length;
  if (n >= 3 && word[n - 1] === word[n - 2] && !/[aeiouls]/.test(word[n - 1] ?? '')) return word.slice(0, -1);
  if (n >= 4 && word.endsWith('ll')) return word.slice(0, -1);
  return word;
}

/** Tiny English stemmer: `-ies`, `-ing`, `-ed`, `-s`, final `-e`. Not linguistic, only consistent. */
export function stem(word: string): string {
  let w = word;
  if (w.length <= 3 || /\d/.test(w)) return w;
  if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`;
  else if (w.length > 3 && w.endsWith('s') && !/(ss|us|is|ys)$/.test(w)) w = w.slice(0, -1);
  if (w.length > 5 && w.endsWith('ing')) w = undouble(w.slice(0, -3));
  else if (w.length > 4 && w.endsWith('ed')) w = undouble(w.slice(0, -2));
  if (w.length > 4 && w.endsWith('e')) w = w.slice(0, -1);
  return w;
}

/** A word after mapping: `raw` (mapped, unstemmed) and `stem`. */
export type Token = { raw: string; stem: string };

/** Cleaned text → mapped words (multi-word mappings are split). Keeps stop words. */
export function words(input: string): string[] {
  const out: string[] = [];
  for (const w of cleanText(input).split(' ')) {
    if (!w) continue;
    const mapped = WORD_MAP[w] ?? w;
    for (const part of mapped.split(' ')) out.push(part);
  }
  return out;
}

/** Topic tokens: mapped, stop words removed, stemmed, de-duplicated (order kept). */
export function tokenize(input: string): Token[] {
  const seen = new Set<string>();
  const out: Token[] = [];
  for (const raw of words(input)) {
    if (STOP_WORDS.has(raw)) continue;
    const s = stem(raw);
    if (seen.has(s)) continue;
    seen.add(s);
    out.push({ raw, stem: s });
  }
  return out;
}

/** The mapped sentence as one string (stop words kept), for phrase checks. */
export function normalize(input: string): string {
  return words(input).join(' ');
}

/** Classic Levenshtein distance with an early exit once it exceeds `max`. */
export function levenshtein(a: string, b: string, max = 2): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const v = Math.min((prev[j] ?? 0) + 1, (cur[j - 1] ?? 0) + 1, (prev[j - 1] ?? 0) + cost);
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length] ?? max + 1;
}
