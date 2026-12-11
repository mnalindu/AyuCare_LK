import { queryKeys } from '@/api/queryKeys';
import { todayStats } from '@/features/doctor/logic';
import { aheadLabel, waitLabel } from '@/features/patient/queue';
import { t } from '@/i18n';
import { formatTime12, relativeDayLabel, todayColombo } from '@/lib/datetime';
import { stripDoctorTitle } from '@/lib/format';
import type { Appointment, DoctorAppointment, DoctorQueue, PatientQueue, PublicDoctor } from '@/types';

import type { AssistantAction, AssistantAudience, BrainResult, LiveDataContext } from '../types';

import { normalize } from './normalize';

export type LiveIntentId =
  | 'live.nextAppointment'
  | 'live.appointmentCounts'
  | 'live.myQueue'
  | 'live.turnNear'
  | 'live.doctorToday'
  | 'live.nextPatient'
  | 'live.queueSize'
  | 'live.branch'
  | 'live.doctors';

export const LIVE_TEXT = {
  error: "I couldn't load that right now. Please try again.",
  offlinePrefix: "You're offline, showing the last saved info.",
  offlineNone: "You're offline and there is no saved info for that yet. Please connect to the internet and try again.",
  noBranch: "You haven't chosen a hospital yet. Choose your hospital first, then sign in.",
  signInPatient: 'Please sign in as a patient to see your own appointments and queue.',
} as const;

const ACTIONS = {
  chooseHospital: { label: 'Choose hospital', route: '/branch-picker' },
  signIn: { label: 'Sign in', route: '/sign-in' },
  book: { label: 'Book an appointment', route: '/book' },
  appointments: { label: 'Open Appointments', route: '/appointments' },
  queue: { label: 'Open Live queue', route: '/queue' },
  doctorToday: { label: 'Open Today', route: '/doctor/today' },
  doctorQueue: { label: 'Open Queue', route: '/doctor/queue' },
  search: { label: 'Search', route: '/search' },
} as const satisfies Record<string, AssistantAction>;

const PATIENT_INTENTS: readonly LiveIntentId[] = [
  'live.nextAppointment',
  'live.appointmentCounts',
  'live.myQueue',
  'live.turnNear',
];
const DOCTOR_INTENTS: readonly LiveIntentId[] = ['live.doctorToday', 'live.nextPatient', 'live.queueSize'];

// ---------------------------------------------------------------- detection

const HOW_TO = /\b(how|where|why|steps|mean|means|meaning|calculated|calculate|accurate|work|works)\b/;
const CHANGE_WORDS = /\b(cancel|cancelled|reschedule|change|book|booking|move|switch|choose|select|pick|channel)\b/;
const DOCTOR_WORD =
  /\b(doctor|specialist|specialists|consultant|consultants|surgeon|surgeons|physician|physicians|dentist|dentists|\w+ologists?|\w+icians?)\b/;
const LIST_CUE = /\b(list|which|any|available|is there|are there|who are|all|show me|show the|names of)\b/;

/** Which live answer (if any) this question asks for, for this audience. Read-only questions only. */
export function detectLiveIntent(input: string, audience: AssistantAudience): LiveIntentId | null {
  const s = normalize(input);
  const howTo = HOW_TO.test(s);
  const changing = CHANGE_WORDS.test(s);

  if (audience !== 'doctor') {
    if (
      /\bhow many (patients |people )?(are )?(ahead|before|in front)\b/.test(s) ||
      /\bqueue eke kiweniyada\b/.test(s) ||
      /\bwhere am i in (the |my )?queue\b/.test(s) ||
      (!howTo && !changing && /\bmy (queue|token|queue number|number|position|queue status)\b/.test(s))
    ) {
      return 'live.myQueue';
    }
    if (
      /\bis my turn (near|close|soon|next|coming)\b/.test(s) ||
      /\bwhen (is|will be|will it be) my turn\b/.test(s) ||
      /\bkochchara\b/.test(s) ||
      (!/\b(calculated|calculate|accurate|change|changed)\b/.test(s) &&
        (/\bhow long (will|do|until|till|before|more|is)\b/.test(s) || /\bmy wait(ing)? time\b/.test(s)))
    ) {
      return 'live.turnNear';
    }
    if (!changing && /\bhow many (appointment|appointments|booking|bookings|visit|visits)\b/.test(s)) {
      return 'live.appointmentCounts';
    }
    if (
      !howTo &&
      !changing &&
      (/\b(next|upcoming) (appointment|visit|booking)\b/.test(s) ||
        /\bwhen is my (appointment|visit|booking)\b/.test(s) ||
        /\bdo i have (an |any )?(appointment|appointments|visit|booking)\b/.test(s))
    ) {
      return 'live.nextAppointment';
    }
  }

  if (audience === 'doctor') {
    if (
      /\bhow many (patients |people )?(are )?(waiting|in (my |the )?queue)\b/.test(s) ||
      /\bqueue (size|length)\b/.test(s) ||
      /\bhow (big|long) is (my |the )?queue\b/.test(s)
    ) {
      return 'live.queueSize';
    }
    if (
      !howTo &&
      !/\b(call|calling|disabled|button)\b/.test(s) &&
      (/\b(who is|whos) (my )?next\b/.test(s) || /\bnext patient\b/.test(s))
    ) {
      return 'live.nextPatient';
    }
    if (
      !/\b(what does|where|tab)\b/.test(s) &&
      (/\btodays? (summary|stats|statistics|numbers|count|counts)\b/.test(s) ||
        /\bhow many (appointment|appointments|patient|patients)\b.*\btoday\b/.test(s) ||
        /\btoday\b.*\bhow many\b/.test(s) ||
        /\bmy day\b/.test(s) ||
        /\b(summary|stats) (for|of) today\b/.test(s))
    ) {
      return 'live.doctorToday';
    }
  }

  if (
    !changing &&
    !/\bhow\b/.test(s) &&
    (/\b(which|what) (hospital|branch|clinic) (am i|is this|is selected|i am|did i)\b/.test(s) ||
      /\b(my|current|selected) (hospital|branch)\b/.test(s))
  ) {
    return 'live.branch';
  }

  if (!howTo && !changing && DOCTOR_WORD.test(s) && LIST_CUE.test(s) && !/\b(signin|profile|schedule|next)\b/.test(s)) {
    return 'live.doctors';
  }
  return null;
}

// ---------------------------------------------------------------- data access

type Loaded<T> = { ok: true; data: T; offline: boolean } | { ok: false; reason: 'offline' | 'failed' };

/** Same keys and functions as the screens: cached data is reused, offline uses the last saved copy. */
async function load<T>(ctx: LiveDataContext, queryKey: readonly unknown[], queryFn: () => Promise<T>): Promise<Loaded<T>> {
  if (!ctx.online) {
    const cached = ctx.queryClient.getQueryData<T>(queryKey);
    return cached === undefined ? { ok: false, reason: 'offline' } : { ok: true, data: cached, offline: true };
  }
  try {
    const data = await ctx.queryClient.fetchQuery({ queryKey, queryFn, staleTime: 5_000, retry: false, networkMode: 'always' });
    return { ok: true, data, offline: false };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

function card(id: LiveIntentId, text: string, offline: boolean, actions?: AssistantAction[]): BrainResult {
  return {
    text: offline ? `${LIVE_TEXT.offlinePrefix}\n${text}` : text,
    kind: 'card',
    intent: { type: 'live', id, confidence: 1 },
    ...(actions?.length ? { actions } : {}),
  };
}

function message(id: LiveIntentId, text: string, actions?: AssistantAction[]): BrainResult {
  return { text, kind: 'text', intent: { type: 'live', id, confidence: 1 }, ...(actions?.length ? { actions } : {}) };
}

function failure(id: LiveIntentId, reason: 'offline' | 'failed'): BrainResult {
  return message(id, reason === 'offline' ? LIVE_TEXT.offlineNone : LIVE_TEXT.error);
}

// ---------------------------------------------------------------- formatting

/** Doctor-facing patient name: first name + last initial only ("Kasun P."). */
export function firstNameInitial(name: string): string {
  const parts = stripDoctorTitle(name).split(/\s+/).filter(Boolean);
  const first = parts[0] ?? '';
  if (parts.length < 2) return first;
  const initial = (parts[parts.length - 1] ?? '').charAt(0).toUpperCase();
  return initial ? `${first} ${initial}.` : first;
}

const drName = (name: string): string => t('common.dr', { name: stripDoctorTitle(name) });

function dayPhrase(date: string, today: string): string {
  const label = relativeDayLabel(date, today);
  return label === 'Today' || label === 'Tomorrow' || label === 'Yesterday' ? label.toLowerCase() : `on ${label}`;
}

function queueLine(q: PatientQueue): string {
  const head = `Your number is ${q.queueNumber} with ${drName(q.doctorName)}.`;
  switch (q.status) {
    case 'NOT_CHECKED_IN':
      return `${head} Status: ${t('queue.status.NOT_CHECKED_IN')}. Please check in at the reception desk.`;
    case 'WAITING': {
      const wait = waitLabel(q.estimatedWaitMinutes);
      const waitText = wait ? ` Estimated wait: ${wait} (an estimate, it may change).` : '';
      return `${head} Status: ${t('queue.status.WAITING')}. ${aheadLabel(q.patientsAhead)}.${waitText}`;
    }
    case 'CALLED':
      return `It's your turn. ${t('queue.called', { doctor: stripDoctorTitle(q.doctorName) })}.`;
    case 'IN_CONSULTATION':
      return `${head} Status: ${t('queue.status.IN_CONSULTATION')}. You are with the doctor now.`;
    case 'COMPLETED':
      return `${head} Status: ${t('queue.status.COMPLETED')}. Your visit today is complete.`;
    case 'SKIPPED':
    default:
      return `${head} Status: ${t('queue.status.SKIPPED')}. You missed your call. Please speak to the reception desk.`;
  }
}

const NO_QUEUE_TEXT = 'You have no queue today. On the day of your visit, your number shows in the Queue tab.';

/** Lower-case word pieces of a doctor's name and specialty. */
function doctorWords(d: PublicDoctor): string[] {
  return `${stripDoctorTitle(d.fullName)} ${d.specialty}`.toLowerCase().split(/[^a-z]+/).filter(Boolean);
}

const GENERIC_DOCTOR_WORDS = new Set([
  'doctor', 'doctors', 'specialist', 'specialists', 'consultant', 'consultants', 'list', 'which', 'any', 'available',
  'there', 'who', 'are', 'all', 'show', 'me', 'the', 'is', 'a', 'an', 'in', 'at', 'of', 'this', 'hospital', 'branch',
  'today', 'names', 'name', 'and', 'or', 'do', 'you', 'have', 'here', 'clinic', 'please', 'for', 'my', 'what', 'some',
]);

/** Words of the question that name a doctor or a specialty (e.g. "cardiologist", "perera"). */
function doctorTerms(input: string): string[] {
  return normalize(input)
    .split(' ')
    .filter((w) => w.length >= 3 && !GENERIC_DOCTOR_WORDS.has(w))
    .map((w) => (w === 'pediatrician' || w === 'pediatrics' ? 'paediatrics' : w));
}

/** Same word, or the same 5-letter root ("cardiologist" ~ "Cardiology", "paediatrician" ~ "Paediatrics"). */
function termMatches(term: string, word: string): boolean {
  if (term === word) return true;
  return term.length >= 5 && word.length >= 5 && term.slice(0, 5) === word.slice(0, 5);
}

const MAX_DOCTORS = 8;

// ---------------------------------------------------------------- handlers

export type LiveRequest = { input: string; audience: AssistantAudience; live?: LiveDataContext };

export async function runLiveIntent(id: LiveIntentId, req: LiveRequest): Promise<BrainResult> {
  const ctx = req.live;
  if (!ctx) return message(id, LIVE_TEXT.error);
  const branch = ctx.branch;

  const needsSignIn = PATIENT_INTENTS.includes(id) && req.audience !== 'patient';
  if (!branch) {
    return message(id, LIVE_TEXT.noBranch, needsSignIn ? [ACTIONS.chooseHospital, ACTIONS.signIn] : [ACTIONS.chooseHospital]);
  }
  if (needsSignIn) return message(id, LIVE_TEXT.signInPatient, [ACTIONS.signIn]);
  if (DOCTOR_INTENTS.includes(id) && req.audience !== 'doctor') return message(id, LIVE_TEXT.error);

  const b = branch.id;
  const today = todayColombo(ctx.now ? ctx.now() : new Date());

  switch (id) {
    case 'live.branch': {
      const city = branch.city ? `, ${branch.city}` : '';
      return card(id, `You're using ${branch.name}${city}. You can switch hospital from Profile > Settings > Hospital.`, false, [
        { label: 'Switch hospital', route: '/branch-picker' },
      ]);
    }

    case 'live.doctors': {
      const res = await load<PublicDoctor[]>(ctx, queryKeys.public.doctors(b), () => ctx.api.public.listDoctors(branch));
      if (!res.ok) return failure(id, res.reason);
      const terms = doctorTerms(req.input);
      const matches = terms.length
        ? res.data.filter((d) => {
            const ws = doctorWords(d);
            return terms.some((term) => ws.some((w) => termMatches(term, w)));
          })
        : res.data;
      const actions: AssistantAction[] = req.audience === 'patient' ? [ACTIONS.search, ACTIONS.book] : [ACTIONS.search];
      if (matches.length === 0) {
        const what = terms.length ? 'a doctor matching that' : 'any doctors';
        return card(id, `I couldn't find ${what} at ${branch.name}. Try Search to see all doctors.`, res.offline, actions);
      }
      const lines = matches.slice(0, MAX_DOCTORS).map((d) => `- ${drName(d.fullName)}, ${d.specialty}`);
      const more = matches.length > MAX_DOCTORS ? `\nand ${matches.length - MAX_DOCTORS} more in Search.` : '';
      return card(id, `Doctors at ${branch.name}:\n${lines.join('\n')}${more}`, res.offline, actions);
    }

    case 'live.nextAppointment': {
      const res = await load<Appointment[]>(ctx, queryKeys.patient.appointmentList(b, 'upcoming'), () =>
        ctx.api.patient.listAppointments('upcoming'),
      );
      if (!res.ok) return failure(id, res.reason);
      const next = res.data[0];
      if (!next) return card(id, 'You have no upcoming appointments.', res.offline, [ACTIONS.book]);
      const text =
        `Your next appointment is with ${drName(next.doctor.fullName)} (${next.doctor.specialty}) ` +
        `${dayPhrase(next.date, today)} at ${formatTime12(next.time)}. Status: ${t(`status.${next.status}`)}.`;
      return card(id, text, res.offline, [{ label: 'View appointment', route: '/appointment/[id]', params: { id: next.id } }]);
    }

    case 'live.appointmentCounts': {
      const scopes = ['upcoming', 'past', 'cancelled'] as const;
      const results = await Promise.all(
        scopes.map((scope) =>
          load<Appointment[]>(ctx, queryKeys.patient.appointmentList(b, scope), () => ctx.api.patient.listAppointments(scope)),
        ),
      );
      const failed = results.find((r) => !r.ok);
      if (failed && !failed.ok) return failure(id, failed.reason);
      const counts = results.map((r) => (r.ok ? r.data.length : 0));
      const offline = results.some((r) => r.ok && r.offline);
      const text = `In Appointments you have ${counts[0] ?? 0} upcoming, ${counts[1] ?? 0} past and ${counts[2] ?? 0} cancelled.`;
      return card(id, text, offline, [ACTIONS.appointments]);
    }

    case 'live.myQueue':
    case 'live.turnNear': {
      const res = await load<PatientQueue | null>(ctx, queryKeys.patient.queue(b), () => ctx.api.queue.getMyQueue());
      if (!res.ok) return failure(id, res.reason);
      const q = res.data;
      if (!q) return card(id, NO_QUEUE_TEXT, res.offline, [ACTIONS.queue]);
      let text = queueLine(q);
      if (id === 'live.turnNear' && q.status === 'WAITING') {
        text = `${q.patientsAhead <= 2 ? 'Yes, your turn is near.' : 'Not yet.'} ${text}`;
      }
      return card(id, text, res.offline, [ACTIONS.queue]);
    }

    case 'live.doctorToday': {
      const [appts, queue] = await Promise.all([
        load<DoctorAppointment[]>(ctx, queryKeys.doctor.appointmentList(b, today, today, ''), () =>
          ctx.api.doctor.listAppointments({ from: today, to: today, q: undefined }),
        ),
        load<DoctorQueue>(ctx, queryKeys.doctor.queue(b), () => ctx.api.queue.getDoctorQueue()),
      ]);
      if (!appts.ok) return failure(id, appts.reason);
      const stats = todayStats(appts.data, queue.ok ? queue.data : undefined);
      const avg = stats.avgConsult !== null ? ` Avg consult: ${stats.avgConsult} min.` : '';
      const text = `Today you have ${stats.appointments} appointments, ${stats.waiting} waiting and ${stats.completed} completed.${avg}`;
      return card(id, text, appts.offline || (queue.ok && queue.offline), [ACTIONS.doctorToday, ACTIONS.doctorQueue]);
    }

    case 'live.nextPatient':
    case 'live.queueSize': {
      const res = await load<DoctorQueue>(ctx, queryKeys.doctor.queue(b), () => ctx.api.queue.getDoctorQueue());
      if (!res.ok) return failure(id, res.reason);
      const q = res.data;
      if (id === 'live.queueSize') {
        const count = (status: string) => q.entries.filter((e) => e.status === status).length;
        const waiting = count('WAITING');
        const text = `${waiting === 1 ? '1 patient is' : `${waiting} patients are`} waiting in your queue. Done: ${count('COMPLETED')}, Skipped: ${count('SKIPPED')}.`;
        return card(id, text, res.offline, [ACTIONS.doctorQueue]);
      }
      if (q.current) {
        return card(id, `Current patient: ${firstNameInitial(q.current.patientDisplayName)} (No. ${q.current.queueNumber}).`, res.offline, [
          ACTIONS.doctorQueue,
        ]);
      }
      const next = q.entries.find((e) => e.status === 'WAITING');
      if (!next) return card(id, 'No patients are waiting.', res.offline, [ACTIONS.doctorQueue]);
      return card(id, `Next patient: ${firstNameInitial(next.patientDisplayName)} (No. ${next.queueNumber}).`, res.offline, [
        ACTIONS.doctorQueue,
      ]);
    }

    default:
      return message(id, LIVE_TEXT.error);
  }
}
