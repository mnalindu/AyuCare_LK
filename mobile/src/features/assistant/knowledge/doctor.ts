import type { KnowledgeEntry } from './types';

/** Doctor topics: today, appointments, queue, schedule, profile. */
export const doctorEntries: KnowledgeEntry[] = [
  {
    id: 'doctor-today',
    audience: 'doctor',
    title: 'Today dashboard',
    keywords: ['today', 'dashboard', 'home', 'stats', 'summary', 'waiting', 'completed'],
    synonyms: [
      'my day',
      'today summary',
      'how many patients today',
      'avg consult',
      'ada appointments',
      'ada patients la keeyada',
    ],
    examples: [
      'What does the Today tab show?',
      'How many appointments do I have today?',
      'Where do I see my day at a glance?',
      'What is Avg consult?',
    ],
    answer:
      'The "Today" tab shows "Appointments today", "Waiting now", "Completed" and "Avg consult" (average consultation time).\n' +
      'Below that you see the "Next patient" and "Today\'s appointments". Tap an appointment to open it, or open the Queue to call patients.',
    actions: [
      { label: 'Open Today', route: '/doctor/today' },
      { label: 'Open Queue', route: '/doctor/queue' },
    ],
    related: ['doctor-appointments', 'doctor-call-next'],
  },
  {
    id: 'doctor-appointments',
    audience: 'doctor',
    title: 'Appointments list',
    keywords: ['appointments', 'list', 'tomorrow', 'week', 'search', 'patient', 'find'],
    synonyms: [
      'my appointments',
      'tomorrow appointments',
      'this week bookings',
      'find a patient',
      'appointments list eka',
      'heta appointments',
    ],
    examples: [
      'Where do I see tomorrow\'s appointments?',
      'How do I find a patient\'s appointment?',
      'Can I see appointments for this week?',
      'How do I open the appointments list?',
    ],
    answer:
      '1. From "Today", open "Appointments".\n' +
      '2. Choose "Today", "Tomorrow" or "This week".\n' +
      '3. Use "Search patient name" to filter.\n' +
      'Tap an appointment to see the patient\'s details, reason for visit, allergies and notes.',
    actions: [{ label: 'Open Appointments', route: '/doctor/appointments' }],
    related: ['doctor-appointment-detail', 'doctor-today'],
  },
  {
    id: 'doctor-appointment-detail',
    audience: 'doctor',
    title: 'Mark completed or no show',
    keywords: ['completed', 'show', 'mark', 'detail', 'appointment', 'absent', 'actions'],
    synonyms: [
      'mark no show',
      'mark completed',
      'patient did not come',
      'close appointment',
      'no show karanna',
      'patient awe naha',
    ],
    examples: [
      'How do I mark a patient as no show?',
      'How do I mark an appointment completed?',
      'The patient did not come, what do I do?',
      'Why are there no actions on this appointment?',
    ],
    answer:
      'Open the appointment from "Appointments" or "Today":\n' +
      '- "Mark completed" appears when the patient is checked in or in consultation.\n' +
      '- "Mark no show" appears for today\'s or earlier appointments that are not finished.\n' +
      'Each asks you to confirm. If neither applies you see "No actions are available for this appointment."',
    actions: [{ label: 'Open Appointments', route: '/doctor/appointments' }],
    related: ['doctor-appointments', 'doctor-consultation-actions'],
  },
  {
    id: 'doctor-call-next',
    audience: 'doctor',
    title: 'Call next patient',
    keywords: ['call', 'next', 'patient', 'queue', 'disabled'],
    synonyms: [
      'call the next patient',
      'next patient',
      'call next button',
      'cannot call next',
      'next patient call karanna',
      'eelanga patient',
    ],
    examples: [
      'How do I call the next patient?',
      'Why is Call next patient disabled?',
      'How do I call a patient from the queue?',
      'Who is next in my queue?',
    ],
    answer:
      '1. Open the "Queue" tab.\n' +
      '2. Tap "Call next patient". The first waiting patient becomes "Called" and the patient sees it on their phone.\n' +
      'It is disabled when "No patients are waiting." or when you must "Complete or skip the current patient first."',
    actions: [{ label: 'Open Queue', route: '/doctor/queue' }],
    related: ['doctor-consultation-actions', 'doctor-queue-order', 'doctor-queue-conflict'],
  },
  {
    id: 'doctor-consultation-actions',
    audience: 'doctor',
    title: 'Start, complete or skip',
    keywords: ['start', 'complete', 'skip', 'consultation', 'current', 'finish'],
    synonyms: [
      'start consultation',
      'finish consultation',
      'skip patient',
      'patient not present',
      'consultation eka patan ganna',
      'skip karanna',
    ],
    examples: [
      'How do I start a consultation?',
      'How do I complete the current patient?',
      'How do I skip a patient who is not here?',
      'What does Skip (no show) do?',
    ],
    answer:
      'In the "Queue" tab, under "Current patient":\n' +
      '- After calling, tap "Start consultation" (or "Skip (no show)" if the patient is not present; you confirm first).\n' +
      '- During the consultation, tap "Complete".\n' +
      'Skipped patients are marked as not present; completed ones count as "Done".',
    actions: [{ label: 'Open Queue', route: '/doctor/queue' }],
    related: ['doctor-call-next', 'doctor-queue-conflict'],
  },
  {
    id: 'doctor-queue-conflict',
    audience: 'doctor',
    title: 'Queue changed on another device',
    keywords: ['another', 'device', 'changed', 'already', 'conflict', 'called', 'error'],
    synonyms: [
      'queue changed on another device',
      'already called',
      'two devices',
      'someone else called',
      'wena device ekaka',
    ],
    examples: [
      'It says the queue changed on another device',
      'What if the patient was already called on another device?',
      'Why did my queue refresh by itself?',
      'Can I use the queue on two devices?',
    ],
    answer:
      'If the queue was changed somewhere else (for example the patient was already called on another device), the app shows "The queue changed on another device. Showing the latest." and reloads the queue.\n' +
      'Nothing is done twice. Check the latest list and continue from there.',
    actions: [{ label: 'Open Queue', route: '/doctor/queue' }],
    related: ['doctor-call-next', 'doctor-consultation-actions'],
  },
  {
    id: 'doctor-queue-order',
    audience: 'doctor',
    title: 'Who is in my queue',
    keywords: ['queue', 'order', 'urgent', 'priority', 'empty', 'reception', 'waiting'],
    synonyms: [
      'queue order',
      'why is my queue empty',
      'urgent patients',
      'priority patients',
      'queue eka his',
      'queue eke order eka',
    ],
    examples: [
      'Why is my queue empty?',
      'In what order are patients in my queue?',
      'How are urgent patients handled?',
      'When do patients appear in my queue?',
    ],
    answer:
      'Patients appear in your queue after reception checks them in. "Queue order" lists the current patient first, then waiting patients: "Urgent" first, then by number.\n' +
      'The counts show "Waiting", "Done" and "Skipped". It refreshes by itself; pull down to refresh.',
    actions: [{ label: 'Open Queue', route: '/doctor/queue' }],
    related: ['doctor-call-next'],
  },
  {
    id: 'doctor-schedule',
    audience: 'doctor',
    title: 'My schedule',
    keywords: ['schedule', 'hours', 'working', 'slots', 'leave', 'availability', 'change'],
    synonyms: [
      'working hours',
      'change my schedule',
      'my time slots',
      'add leave',
      'schedule eka',
      'schedule eka maru karanna',
    ],
    examples: [
      'Where can I see my schedule?',
      'How do I change my working hours?',
      'Can I add leave in the app?',
      'How many slots are booked this week?',
    ],
    answer:
      'The "Schedule" tab shows this week and next week. Pick a day to see "Working hours", "Time slots" and how many are booked or free.\n' +
      'It is read-only: schedule changes are made by clinic administration.',
    actions: [{ label: 'Open Schedule', route: '/doctor/schedule' }],
    related: ['doctor-profile', 'doctor-today'],
  },
  {
    id: 'doctor-profile',
    audience: 'doctor',
    title: 'Doctor profile',
    keywords: ['profile', 'specialty', 'registration', 'details', 'phone', 'email', 'edit'],
    synonyms: [
      'my profile',
      'change my details',
      'registration number',
      'update my phone',
      'profile eka',
    ],
    examples: [
      'Where is my doctor profile?',
      'Can I change my phone number?',
      'Where do I see my registration number?',
      'How do I edit my specialty?',
    ],
    answer:
      'Open the "Profile" tab to see your Specialty, Registration number, Email and Phone.\n' +
      'These details are read-only: contact details are managed by clinic administration. Profile also has Settings (Appearance, Hospital, "Change password") and "Sign out".',
    actions: [{ label: 'Open Profile', route: '/doctor/profile' }],
    related: ['change-password', 'theme', 'sign-out'],
  },
  {
    id: 'doctor-booking',
    audience: 'doctor',
    title: 'Booking for patients',
    keywords: ['book', 'booking', 'new', 'make', 'create', 'add', 'channel'],
    synonyms: [
      'book an appointment',
      'make a booking',
      'add an appointment',
      'book for a patient',
      'appointment ekak book karanna',
    ],
    examples: [
      'How do I book an appointment?',
      'Can I book an appointment for a patient?',
      'How do I add a new appointment?',
      'Can I make a booking from the doctor app?',
    ],
    answer:
      'Doctors cannot book appointments in this app. Patients book in the AyuCare app with "Book an appointment", or the clinic can help them.\n' +
      'Booked appointments with you show in the "Appointments" tab and on "Today".',
    actions: [{ label: 'Open Appointments', route: '/doctor/appointments' }],
    related: ['doctor-appointments', 'doctor-today'],
  },
];
