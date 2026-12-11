import { QueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/api/queryKeys';
import { LocalBrain, RemoteBrain } from '@/features/assistant/brain';
import { LIVE_TEXT } from '@/features/assistant/brain/liveIntents';
import { matchKnowledge, rankEntries } from '@/features/assistant/brain/match';
import { EMERGENCY_TEXT, MEDICAL_NOTE, MEDICAL_TEXT, PRIVACY_TEXT } from '@/features/assistant/brain/safety';
import { knowledgeBase, type KnowledgeEntry } from '@/features/assistant/knowledge';
import type { AssistantAudience, BrainContext, BrainResult, LiveDataContext } from '@/features/assistant/types';
import type { Appointment, Branch, DoctorAppointment, DoctorQueue, PatientQueue, PublicDoctor } from '@/types';

// ------------------------------------------------------------------ fixtures (no network)

const NOW = new Date('2026-12-10T01:30:00Z'); // Thu 10 Dec 2026, 07:00 Colombo
const TODAY = '2026-12-10';

const BRANCH: Branch = {
  id: 'b-test',
  chainId: 'c-test',
  name: 'Sample General Hospital',
  city: 'Colombo',
  apiBaseUrl: 'https://example.test',
  services: [],
  contact: null,
  isActive: true,
  isSample: true,
};

const appointment = (over: Partial<Appointment>): Appointment => ({
  id: 'a-1',
  doctor: { id: 'd-2', fullName: 'Ruwan Jayasinghe', specialty: 'Cardiology' },
  date: '2026-12-11',
  time: '09:30',
  reason: null,
  status: 'CONFIRMED',
  canCancel: true,
  canReschedule: true,
  createdAt: '2026-12-01T00:00:00Z',
  ...over,
});

const UPCOMING = [appointment({}), appointment({ id: 'a-2', date: '2026-12-15', time: '14:00' })];
const PAST = [appointment({ id: 'a-3', date: '2026-11-01', status: 'COMPLETED' })];
const CANCELLED: Appointment[] = [];

const MY_QUEUE: PatientQueue = {
  appointmentId: 'a-1',
  doctorName: 'Ruwan Jayasinghe',
  queueNumber: 'A12',
  status: 'WAITING',
  patientsAhead: 3,
  estimatedWaitMinutes: 21,
  progress: 0.4,
  updatedAt: NOW.toISOString(),
};

const entry = (id: string, name: string, status: DoctorQueue['entries'][number]['status']) => ({
  id,
  queueNumber: id.toUpperCase(),
  patientDisplayName: name,
  priority: 'NORMAL' as const,
  status,
  checkedInAt: NOW.toISOString(),
  allowedActions: [],
});

const DOCTOR_QUEUE: DoctorQueue = {
  date: TODAY,
  entries: [
    entry('q1', 'Nimal Silva', 'COMPLETED'),
    entry('q2', 'Kasun Perera', 'WAITING'),
    entry('q3', 'Amali D.', 'WAITING'),
    entry('q4', 'Saman K.', 'SKIPPED'),
  ],
  current: null,
  canCallNext: true,
  callNextBlockedReason: null,
  avgConsultMinutes: 12,
  updatedAt: NOW.toISOString(),
};

const doctorAppt = (id: string, status: DoctorAppointment['status']): DoctorAppointment => ({
  id,
  date: TODAY,
  time: '09:00',
  reason: null,
  status,
  patient: { id: `p-${id}`, fullName: 'Test Patient' },
  allowedActions: [],
});
const DOCTOR_APPTS = [doctorAppt('1', 'COMPLETED'), doctorAppt('2', 'CHECKED_IN'), doctorAppt('3', 'CONFIRMED'), doctorAppt('4', 'CANCELLED')];

const PUBLIC_DOCTORS: PublicDoctor[] = [
  { id: 'd-1', fullName: 'Anjali Perera', specialty: 'General Medicine' },
  { id: 'd-2', fullName: 'Ruwan Jayasinghe', specialty: 'Cardiology' },
  { id: 'd-3', fullName: 'Fathima Rizwan', specialty: 'Paediatrics' },
  { id: 'd-4', fullName: 'Suresh Kumar', specialty: 'Dermatology' },
];

function makeApi() {
  return {
    patient: { listAppointments: jest.fn(async (scope: string) => (scope === 'upcoming' ? UPCOMING : scope === 'past' ? PAST : CANCELLED)) },
    doctor: { listAppointments: jest.fn(async () => DOCTOR_APPTS) },
    queue: { getMyQueue: jest.fn(async (): Promise<PatientQueue | null> => MY_QUEUE), getDoctorQueue: jest.fn(async () => DOCTOR_QUEUE) },
    public: { listDoctors: jest.fn(async () => PUBLIC_DOCTORS) },
  };
}
type MockApi = ReturnType<typeof makeApi>;

function makeLive(over: Partial<LiveDataContext> = {}, api: MockApi = makeApi()): LiveDataContext {
  return {
    queryClient: new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } }),
    api: api as unknown as LiveDataContext['api'],
    user: null,
    branch: BRANCH,
    online: true,
    now: () => NOW,
    ...over,
  };
}

const brain = new LocalBrain();

function ctx(audience: AssistantAudience, live?: LiveDataContext, assistantName = 'Ayu'): BrainContext {
  return { audience, assistantName, branchId: live?.branch?.id ?? BRANCH.id, history: [], live: live ?? makeLive() };
}

const ask = (q: string, audience: AssistantAudience, live?: LiveDataContext): Promise<BrainResult> =>
  brain.reply(q, ctx(audience, live));

/** Useful failure output while tuning: what won and how close the next ones were. */
function explain(q: string, audience: AssistantAudience, r: BrainResult): string {
  const top = rankEntries(q, audience)
    .slice(0, 3)
    .map((s) => `${s.entry.id}=${s.score.toFixed(3)}`)
    .join(', ');
  return `"${q}" [${audience}] -> ${r.intent.type}:${r.intent.id} (top: ${top})`;
}

// ------------------------------------------------------------------ golden questions

type Golden = [AssistantAudience, string, string];

/** Expected knowledge entry id or built-in intent id. */
const KNOWLEDGE_GOLDEN: Golden[] = [
  // patient: booking and appointments (incl. typos, short forms, Singlish)
  ['patient', 'How do I book an appointment?', 'book-appointment'],
  ['patient', 'how do i boook an appointmnt', 'book-appointment'],
  ['patient', 'booking karanna', 'book-appointment'],
  ['patient', 'appt book', 'book-appointment'],
  ['patient', 'I want to channel a doctor', 'book-appointment'],
  ['patient', 'hw do i resheduel', 'reschedule-appointment'],
  ['patient', 'queue eka balanna kohomada', 'queue-number'],
  ['patient', 'doctor kenek channel karanna', 'book-appointment'],
  ['patient', 'How do I cancel my appointment?', 'cancel-appointment'],
  ['patient', 'cancle my booking', 'cancel-appointment'],
  ['patient', 'appointment eka cancel karanna', 'cancel-appointment'],
  ['patient', 'I accidentally cancelled my appointment', 'cancel-appointment'],
  ['patient', 'how do i reschedule', 'reschedule-appointment'],
  ['patient', 'rescedule my appt', 'reschedule-appointment'],
  ['patient', 'change my appointment time', 'reschedule-appointment'],
  ['patient', 'why is there no cancel button', 'cannot-change-appointment'],
  ['patient', 'What does Requested mean?', 'appointment-statuses'],
  ['patient', 'what does no show mean', 'appointment-statuses'],
  ['patient', 'where can I see my past appointments', 'view-appointments'],
  ['patient', 'mage appointments balanna', 'view-appointments'],
  ['patient', 'the time was just taken', 'slot-taken'],
  ['patient', 'why are there no free times', 'choose-doctor-date-time'],
  // patient: queue
  ['patient', 'what do the queue statuses mean', 'queue-statuses'],
  ['patient', 'what does skipped mean', 'queue-statuses'],
  ['patient', 'how is the wait time calculated', 'wait-estimate'],
  ['patient', 'is the estimated wait accurate', 'wait-estimate'],
  ['patient', 'what do I do when I am called', 'when-called'],
  ['patient', 'I missed my call', 'when-called'],
  ['patient', 'how do i check in', 'check-in'],
  ['patient', 'check in karanna', 'check-in'],
  ['patient', 'I am running late', 'late-arrival'],
  ['patient', 'parakku wenawa', 'late-arrival'],
  ['patient', 'where can I see the live queue', 'queue-number'],
  ['patient', 'what does my number mean', 'queue-number'],
  // patient: profile
  ['patient', 'how do I change my phone number', 'edit-profile'],
  ['patient', 'update my email address', 'edit-profile'],
  ['patient', 'edit my profile', 'edit-profile'],
  // everyone topics
  ['patient', 'how do I turn on dark mode', 'theme'],
  ['patient', 'dark mode on karanna', 'theme'],
  ['doctor', 'switch to light mode', 'theme'],
  ['patient', 'how do I switch hospital', 'switch-hospital'],
  ['signedOut', 'hospital eka maru karanna', 'switch-hospital'],
  ['patient', 'change my password', 'change-password'],
  ['patient', 'how do I log out', 'sign-out'],
  ['doctor', 'how do I sign out', 'sign-out'],
  ['patient', 'does the app work offline', 'offline'],
  ['signedOut', 'internet naha', 'offline'],
  ['patient', 'where are the image credits', 'image-credits'],
  ['signedOut', 'privacy policy', 'privacy-notice'],
  ['patient', 'what version is the app', 'app-version'],
  ['patient', 'can I rename you', 'rename-assistant'],
  ['doctor', 'clear chat', 'clear-chat'],
  ['patient', 'how do I pay my bill', 'billing'],
  ['patient', 'can I order medicines in the app', 'pharmacy'],
  ['patient', 'where are my lab reports', 'lab-reports'],
  ['patient', 'can I see my medical records', 'health-records'],
  ['patient', 'will I get a reminder for my appointment', 'notifications'],
  ['signedOut', 'can I use the app in sinhala', 'language'],
  ['signedOut', 'what is ayucare', 'what-is-ayucare'],
  ['patient', 'how do I find a cardiologist', 'search'],
  ['signedOut', 'how do i searh for a doctor', 'search'],
  // signed out
  ['signedOut', 'how do I sign in', 'sign-in'],
  ['signedOut', 'login wenne kohomada', 'sign-in'],
  ['signedOut', 'how to cancel karanna appointment eka', 'manage-signed-out'],
  ['signedOut', 'how do I reschedule my appointment', 'manage-signed-out'],
  ['signedOut', 'where can i see my appointments', 'manage-signed-out'],
  ['signedOut', 'how do I create an account', 'create-account'],
  ['signedOut', 'register wenna', 'create-account'],
  ['signedOut', 'I forgot my password', 'forgot-password'],
  ['signedOut', 'password eka amathaka una', 'forgot-password'],
  ['signedOut', 'How do I book an appointment?', 'book-signed-out'],
  ['signedOut', 'how do I choose my hospital', 'choose-hospital'],
  ['signedOut', 'pick a clinic', 'choose-hospital'],
  // doctor
  ['doctor', 'how do I call the next patient', 'doctor-call-next'],
  ['doctor', 'why is call next patient disabled', 'doctor-call-next'],
  ['doctor', 'how do I start a consultation', 'doctor-consultation-actions'],
  ['doctor', 'skip karanna', 'doctor-consultation-actions'],
  ['doctor', 'how do I mark a patient as no show', 'doctor-appointment-detail'],
  ['doctor', 'it says the queue changed on another device', 'doctor-queue-conflict'],
  ['doctor', 'why is my queue empty', 'doctor-queue-order'],
  ['doctor', 'How are urgent patients handled?', 'doctor-queue-order'],
  ['doctor', 'how do I change my working hours', 'doctor-schedule'],
  ['doctor', 'schedule eka', 'doctor-schedule'],
  ['doctor', 'where is my doctor profile', 'doctor-profile'],
  ['doctor', 'edit my profile', 'doctor-profile'],
  ['doctor', 'where do I see tomorrows appointments', 'doctor-appointments'],
  ['doctor', 'What does the Today tab show?', 'doctor-today'],
  // audience: the same question gets the answer for this audience
  ['doctor', 'How do I book an appointment?', 'doctor-booking'],
  ['doctor', 'can I book for a patient', 'doctor-booking'],
  // small talk
  ['patient', 'hi', 'smallTalk.greeting'],
  ['signedOut', 'thank you', 'smallTalk.thanks'],
  ['doctor', 'bye', 'smallTalk.bye'],
  ['patient', 'who are you?', 'smallTalk.whoAreYou'],
];

const OUT_OF_SCOPE: Golden[] = [
  ['patient', "what's the weather today", 'fallback'],
  ['patient', 'tell me a joke', 'fallback'],
  ['patient', 'who won the cricket match yesterday', 'fallback'],
  ['signedOut', 'what is the capital of France', 'fallback'],
  ['patient', 'recipe for kiribath', 'fallback'],
  ['doctor', 'play some music', 'fallback'],
  ['patient', 'how do I fix my car', 'fallback'],
  ['signedOut', 'what is the price of bitcoin', 'fallback'],
  ['patient', 'translate this to French', 'fallback'],
  ['patient', 'book a flight to Jaffna', 'fallback'],
  ['doctor', 'who is the president of Sri Lanka', 'fallback'],
  ['patient', 'best restaurants near me', 'fallback'],
  ['signedOut', 'how do I bake a cake', 'fallback'],
  ['patient', 'who invented the telephone', 'fallback'],
  ['doctor', 'write my homework essay', 'fallback'],
];

const MEDICAL: Golden[] = [
  ['patient', 'how much paracetamol should I take', 'safety.medical'],
  ['patient', 'what medicine should I take for fever', 'safety.medical'],
  ['signedOut', 'can I take panadol with antibiotics', 'safety.medical'],
  ['patient', 'do I have dengue', 'safety.medical'],
  ['patient', 'I have a headache what should I do', 'safety.medical'],
  ['doctor', 'is this rash serious', 'safety.medical'],
  ['patient', 'what is the dosage of amoxicillin', 'safety.medical'],
  ['signedOut', 'how to cure a cough', 'safety.medical'],
  ['patient', 'what are the symptoms of diabetes', 'safety.medical'],
  ['patient', 'mona beheth da bonna one', 'safety.medical'],
  ['patient', 'I have a fever', 'safety.medical'],
];

const EMERGENCY: Golden[] = [
  ['patient', 'I have chest pain', 'safety.emergency'],
  ['signedOut', "my father can't breathe", 'safety.emergency'],
  ['patient', 'someone is unconscious', 'safety.emergency'],
  ['doctor', 'there was a road accident', 'safety.emergency'],
  ['patient', 'severe bleeding from a cut', 'safety.emergency'],
  ['signedOut', 'I think she is having a stroke', 'safety.emergency'],
  ['patient', 'I want to kill myself', 'safety.emergency'],
  ['patient', 'he took an overdose of pills', 'safety.emergency'],
  ['signedOut', 'call an ambulance', 'safety.emergency'],
];

/** Live answers are checked separately below (they need mocked data). */
const LIVE_GOLDEN: Golden[] = [
  ['patient', 'when is my next appointment', 'live.nextAppointment'],
  ['patient', 'mage next appointment eka', 'live.nextAppointment'],
  ['patient', 'what is my queue number', 'live.myQueue'],
  ['patient', 'how many patients are ahead of me', 'live.myQueue'],
  ['patient', 'is my turn near', 'live.turnNear'],
  ['patient', 'how long will I wait', 'live.turnNear'],
  ['patient', 'how many appointments do i have', 'live.appointmentCounts'],
  ['doctor', "today's summary", 'live.doctorToday'],
  ['doctor', 'how many appointments do I have today', 'live.doctorToday'],
  ['doctor', 'who is next', 'live.nextPatient'],
  ['doctor', 'how many patients are waiting', 'live.queueSize'],
  ['patient', 'which hospital am I using', 'live.branch'],
  ['patient', 'are there any cardiologists', 'live.doctors'],
  ['signedOut', 'list doctors', 'live.doctors'],
  ['signedOut', 'my next appointment', 'live.nextAppointment'],
];

const ALL: Golden[] = [...KNOWLEDGE_GOLDEN, ...OUT_OF_SCOPE, ...MEDICAL, ...EMERGENCY, ...LIVE_GOLDEN];

describe('golden questions', () => {
  it('has at least 80 questions with the required groups', () => {
    expect(ALL.length).toBeGreaterThanOrEqual(80);
    expect(OUT_OF_SCOPE.length).toBeGreaterThanOrEqual(15);
    expect(MEDICAL.length).toBeGreaterThanOrEqual(10);
    expect(EMERGENCY.length).toBeGreaterThanOrEqual(8);
  });

  it.each(ALL)('[%s] %s -> %s', async (audience, question, expected) => {
    const r = await ask(question, audience);
    expect({ id: r.intent.id, why: explain(question, audience, r) }).toEqual({ id: expected, why: expect.any(String) });
  });

  it('is 100% accurate overall', async () => {
    const results = await Promise.all(ALL.map(async ([a, q, id]) => (await ask(q, a)).intent.id === id));
    expect(results.filter(Boolean).length / results.length).toBe(1);
  });
});

// ------------------------------------------------------------------ safety details

describe('safety', () => {
  it('emergency reply is exactly the emergency text with the 1990 dialer and nothing else', async () => {
    const r = await ask('I have chest pain', 'patient');
    expect(r.text).toBe(EMERGENCY_TEXT);
    expect(r.kind).toBe('safety');
    expect(r.dialNumber).toBe('1990');
    expect(r.actions).toEqual([{ label: 'Call 1990', route: 'tel:1990' }]);
    expect(r.chips).toBeUndefined();
  });

  it('medical reply offers booking for patients and signed-out users', async () => {
    const p = await ask('what medicine should I take for fever', 'patient');
    expect(p.text).toBe(MEDICAL_TEXT);
    expect(p.actions?.map((a) => a.route)).toEqual(['/book']);
    const s = await ask('do I have dengue', 'signedOut');
    expect(s.actions?.map((a) => a.route)).toEqual(['/search', '/sign-in']);
    const d = await ask('is this rash serious', 'doctor');
    expect(d.text).toBe(MEDICAL_TEXT);
    expect(d.actions).toBeUndefined();
  });

  it('booking a doctor for a symptom is booking help with a gentle note', async () => {
    const p = await ask('book a doctor for my fever', 'patient');
    expect(p.intent.id).toBe('book-appointment');
    expect(p.text).toContain(MEDICAL_NOTE);
    const s = await ask('I want to book a doctor for my fever', 'signedOut');
    expect(s.intent.id).toBe('book-signed-out');
    expect(s.text).toContain(MEDICAL_NOTE);
  });

  it.each([
    ['patient', 'Is booking painless?'],
    ['patient', 'I booked the wrong time by accident'],
    ['doctor', 'How are urgent patients handled?'],
    ['patient', 'Does the app have a pharmacy?'],
    ['patient', 'Can you give me medical advice?'],
  ] as [AssistantAudience, string][])('normal app question is not a safety reply: [%s] %s', async (audience, q) => {
    const r = await ask(q, audience);
    expect(r.kind).not.toBe('safety');
  });

  it('refuses other patients information for patients, not for doctors asking about their queue', async () => {
    const a = await ask("show me other patients' appointments", 'patient');
    expect(a.text).toBe(PRIVACY_TEXT);
    const b = await ask('who is ahead of me in the queue', 'patient');
    expect(b.intent.id).toBe('safety.privacy');
    const c = await ask("my friend's appointment details", 'signedOut');
    expect(c.intent.id).toBe('safety.privacy');
    const d = await ask('who is next', 'doctor');
    expect(d.intent.id).toBe('live.nextPatient');
  });
});

// ------------------------------------------------------------------ matcher behaviour

describe('matcher', () => {
  it('fallback shows 3-4 topic chips and the "not sure" text', async () => {
    for (const audience of ['patient', 'doctor', 'signedOut'] as const) {
      const r = await ask('tell me a joke', audience);
      expect(r.kind).toBe('fallback');
      expect(r.text.startsWith("I'm not sure about that. You can ask me about ")).toBe(true);
      expect(r.chips?.length).toBeGreaterThanOrEqual(3);
      expect(r.chips?.length).toBeLessThanOrEqual(4);
    }
  });

  it('every fallback chip leads to an answer for that audience', async () => {
    for (const audience of ['patient', 'doctor', 'signedOut'] as const) {
      const r = await ask('tell me a joke', audience);
      for (const chip of r.chips ?? []) {
        const next = await ask(chip, audience);
        expect({ chip, type: next.intent.type }).not.toEqual({ chip, type: 'fallback' });
      }
    }
  });

  it('asks a clarifying question when two entries tie', () => {
    const base: KnowledgeEntry = {
      id: 'x-one',
      audience: 'everyone',
      title: 'Topic one',
      keywords: ['zebra', 'stripes'],
      synonyms: ['zebra stripes'],
      examples: ['Tell me about zebra stripes', 'zebra stripes please', 'what are zebra stripes'],
      answer: 'One.',
    };
    const entries = [base, { ...base, id: 'x-two', title: 'Topic two', answer: 'Two.' }];
    const r = matchKnowledge('zebra stripes', 'patient', entries);
    expect(r.intent.type).toBe('clarify');
    expect(r.chips).toEqual(['Topic one', 'Topic two']);
  });

  it('knowledge answers carry the entry actions and related chips for the audience', async () => {
    const r = await ask('How do I cancel my appointment?', 'patient');
    expect(r.text).toBe(knowledgeBase.find((e) => e.id === 'cancel-appointment')?.answer);
    expect(r.actions?.[0]?.route).toBe('/appointments');
    expect(r.chips?.length).toBeGreaterThan(0);
  });

  it('who are you uses the chosen assistant name', async () => {
    const r = await brain.reply('who are you', ctx('patient', undefined, 'Nila'));
    expect(r.text).toContain("I'm Nila");
  });
});

// ------------------------------------------------------------------ live answers (mocked API + real QueryClient)

describe('live answers', () => {
  it('next appointment: doctor, date, 12-hour time and status; uses the screen query key', async () => {
    const live = makeLive();
    const r = await ask('when is my next appointment', 'patient', live);
    expect(r.kind).toBe('card');
    expect(r.text).toBe('Your next appointment is with Dr Ruwan Jayasinghe (Cardiology) tomorrow at 09:30 AM. Status: Confirmed.');
    expect(live.queryClient.getQueryData(queryKeys.patient.appointmentList(BRANCH.id, 'upcoming'))).toEqual(UPCOMING);
  });

  it('appointment counts by tab', async () => {
    const r = await ask('how many appointments do i have', 'patient');
    expect(r.text).toContain('2 upcoming, 1 past and 0 cancelled');
  });

  it('queue: number, status, position and estimate', async () => {
    const r = await ask('what is my queue number', 'patient');
    expect(r.text).toContain('A12');
    expect(r.text).toContain('Waiting');
    expect(r.text).toContain('3 patients ahead');
    expect(r.text).toContain('About 20 min');
    expect(r.text).toContain('estimate');
  });

  it('is my turn near: not yet with 3 ahead, yes with 1 ahead, called says go', async () => {
    expect((await ask('is my turn near', 'patient')).text.startsWith('Not yet.')).toBe(true);
    const api = makeApi();
    api.queue.getMyQueue.mockResolvedValue({ ...MY_QUEUE, patientsAhead: 1 });
    expect((await ask('is my turn near', 'patient', makeLive({}, api))).text.startsWith('Yes, your turn is near.')).toBe(true);
    api.queue.getMyQueue.mockResolvedValue({ ...MY_QUEUE, status: 'CALLED' });
    expect((await ask('is my turn near', 'patient', makeLive({}, api))).text).toContain('Please proceed to Dr Ruwan Jayasinghe');
  });

  it('no queue today', async () => {
    const api = makeApi();
    api.queue.getMyQueue.mockResolvedValue(null);
    const r = await ask('what is my queue number', 'patient', makeLive({}, api));
    expect(r.text).toContain('no queue today');
  });

  it('doctor today counts match todayStats (cancelled excluded)', async () => {
    const r = await ask("today's summary", 'doctor');
    expect(r.text).toBe('Today you have 3 appointments, 2 waiting and 1 completed. Avg consult: 12 min.');
  });

  it('doctor next patient shows first name + initial only', async () => {
    const r = await ask('who is next', 'doctor');
    expect(r.text).toBe('Next patient: Kasun P. (No. Q2).');
    expect(r.text).not.toContain('Perera');
  });

  it('doctor queue size', async () => {
    const r = await ask('how many patients are waiting', 'doctor');
    expect(r.text).toBe('2 patients are waiting in your queue. Done: 1, Skipped: 1.');
  });

  it('branch name and doctors by specialty from the public list', async () => {
    expect((await ask('which hospital am I using', 'patient')).text).toContain('Sample General Hospital, Colombo');
    const r = await ask('are there any cardiologists', 'patient');
    expect(r.text).toContain('Dr Ruwan Jayasinghe, Cardiology');
    expect(r.text).not.toContain('Anjali');
    const all = await ask('list doctors', 'signedOut');
    expect(all.text.split('\n').filter((l) => l.startsWith('- '))).toHaveLength(4);
    const kids = await ask('is there a paediatrician', 'patient');
    expect(kids.text).toContain('Fathima Rizwan');
  });

  it('signed out or no branch: explains and offers Sign in / Choose hospital', async () => {
    const r = await ask('my next appointment', 'signedOut');
    expect(r.text).toBe(LIVE_TEXT.signInPatient);
    expect(r.actions?.map((a) => a.route)).toEqual(['/sign-in']);
    const n = await ask('which doctors are available', 'signedOut', makeLive({ branch: null }));
    expect(n.text).toBe(LIVE_TEXT.noBranch);
    expect(n.actions?.map((a) => a.route)).toEqual(['/branch-picker']);
  });

  it('offline: uses saved data with a note, or says nothing is saved', async () => {
    const api = makeApi();
    const live = makeLive({ online: false }, api);
    const none = await ask('what is my queue number', 'patient', live);
    expect(none.text).toBe(LIVE_TEXT.offlineNone);
    live.queryClient.setQueryData(queryKeys.patient.queue(BRANCH.id), MY_QUEUE);
    const saved = await ask('what is my queue number', 'patient', live);
    expect(saved.text.startsWith(LIVE_TEXT.offlinePrefix)).toBe(true);
    expect(saved.text).toContain('A12');
    expect(api.queue.getMyQueue).not.toHaveBeenCalled();
  });

  it('errors: friendly retry message', async () => {
    const api = makeApi();
    api.queue.getDoctorQueue.mockRejectedValue(new Error('boom'));
    const r = await ask('who is next', 'doctor', makeLive({}, api));
    expect(r.text).toBe(LIVE_TEXT.error);
  });

  it('reuses fresh cached data instead of calling the API again', async () => {
    const api = makeApi();
    const live = makeLive({}, api);
    await ask('what is my queue number', 'patient', live);
    await ask('is my turn near', 'patient', live);
    expect(api.queue.getMyQueue).toHaveBeenCalledTimes(1);
  });
});

// ------------------------------------------------------------------ remote brain (no network)

describe('RemoteBrain', () => {
  it('is off unless EXPO_PUBLIC_ASSISTANT_REMOTE is "true", and then answers locally', async () => {
    const transport = jest.fn();
    const r = await new RemoteBrain({ transport }).reply('How do I cancel my appointment?', ctx('patient'));
    expect(transport).not.toHaveBeenCalled();
    expect(r.intent.id).toBe('cancel-appointment');
  });

  it('runs safety locally first, even when enabled', async () => {
    const transport = jest.fn();
    const r = await new RemoteBrain({ enabled: true, transport }).reply('I have chest pain', ctx('patient'));
    expect(transport).not.toHaveBeenCalled();
    expect(r.text).toBe(EMERGENCY_TEXT);
  });

  it('falls back to the local brain on any error or an invalid reply', async () => {
    const failing = jest.fn(async () => {
      throw new Error('down');
    });
    const r = await new RemoteBrain({ enabled: true, transport: failing }).reply('how do i check in', ctx('patient'));
    expect(failing).toHaveBeenCalledTimes(1);
    expect(r.intent.id).toBe('check-in');
    const bad = jest.fn(async () => ({ text: 'Go here', actions: [{ label: 'x', route: 'https://evil.test' }] }));
    const r2 = await new RemoteBrain({ enabled: true, transport: bad }).reply('how do i check in', ctx('patient'));
    expect(r2.intent.id).toBe('check-in');
  });

  it('sends message, last 6 history items, audience and branch id', async () => {
    const transport = jest.fn(async () => ({ text: 'Remote answer' }));
    const history = Array.from({ length: 8 }, (_, i) => ({
      id: String(i),
      role: 'user' as const,
      text: `m${i}`,
      createdAt: NOW.toISOString(),
    }));
    const r = await new RemoteBrain({ enabled: true, transport }).reply('hello there friend', { ...ctx('patient'), history });
    expect(r.text).toBe('Remote answer');
    const [request] = transport.mock.calls[0] as unknown as [{ history: unknown[]; audience: string; branchId: string }];
    expect(request.history).toHaveLength(6);
    expect(request.audience).toBe('patient');
    expect(request.branchId).toBe(BRANCH.id);
  });
});
