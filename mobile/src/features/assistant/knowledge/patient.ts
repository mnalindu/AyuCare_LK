import type { KnowledgeEntry } from './types';

/** Patient topics: booking, appointments, queue, profile. */
export const patientEntries: KnowledgeEntry[] = [
  {
    id: 'book-appointment',
    audience: 'patient',
    title: 'Book an appointment',
    keywords: ['book', 'booking', 'appointment', 'new', 'make', 'channel', 'visit'],
    synonyms: [
      'make an appointment',
      'book a doctor',
      'channel a doctor',
      'get an appointment',
      'booking karanna',
      'appointment ekak ganna',
      'appointment eka book karanna',
      'doctor kenek channel karanna',
    ],
    examples: [
      'How do I book an appointment?',
      'I want to see a doctor',
      'How can I channel a doctor?',
      'How do I make a new booking?',
      'Steps to book a visit',
    ],
    answer:
      'Tap "Book an appointment" on Home (or "Book appointment" in Appointments), then:\n' +
      '1. "Choose a doctor" (search by name or specialty).\n' +
      '2. "Choose a date" within the next 2 weeks.\n' +
      '3. "Choose a time".\n' +
      '4. "Reason for visit" (optional, up to 200 characters).\n' +
      '5. "Review and confirm", then tap "Confirm booking".\n' +
      'Your request goes to the clinic with status "Requested". Follow it in Appointments.',
    actions: [{ label: 'Book an appointment', route: '/book' }],
    related: ['choose-doctor-date-time', 'slot-taken', 'appointment-statuses', 'view-appointments'],
  },
  {
    id: 'choose-doctor-date-time',
    audience: 'patient',
    title: 'Choose doctor, date and time',
    keywords: ['doctor', 'date', 'time', 'slot', 'available', 'availability', 'free', 'specialty', 'choose'],
    synonyms: [
      'free times',
      'available slots',
      'next available',
      'no free times',
      'which day',
      'doctor kenek thoranna',
      'free time ekak',
      'davas thoranna',
    ],
    examples: [
      'How do I choose a doctor?',
      'Why are there no free times?',
      'How far ahead can I book?',
      'How do I pick a time slot?',
      'Can I book a specialist?',
    ],
    answer:
      '1. On "Choose a doctor", search by name or specialty. Each doctor shows "Next available" or "No free times in the next 2 weeks".\n' +
      '2. On "Choose a date", pick a day in the next 2 weeks.\n' +
      '3. On "Choose a time", tap a free time. If you see "No free times on this day", choose another date.\n' +
      'You can have one active appointment with the same doctor per day.',
    actions: [{ label: 'Book an appointment', route: '/book' }],
    related: ['book-appointment', 'slot-taken', 'search'],
  },
  {
    id: 'slot-taken',
    audience: 'patient',
    title: 'Time was just taken',
    keywords: ['taken', 'slot', 'time', 'unavailable', 'gone', 'error', 'booked'],
    synonyms: [
      'time was just taken',
      'slot not available',
      'someone else booked',
      'already booked',
      'time eka ganna bae',
      'slot eka naha',
    ],
    examples: [
      'It says the time was just taken',
      'Why did my time slot disappear?',
      'What if someone else books my time?',
      'Booking failed because the slot is gone',
    ],
    answer:
      'If someone books the same time just before you, the app shows "That time was just taken. Please choose another." and takes you back to "Choose a time".\n' +
      'Your doctor and date stay selected. Pick another free time and confirm again.',
    actions: [{ label: 'Book an appointment', route: '/book' }],
    related: ['book-appointment', 'choose-doctor-date-time'],
  },
  {
    id: 'view-appointments',
    audience: 'patient',
    title: 'My appointments',
    keywords: ['appointments', 'my', 'upcoming', 'past', 'cancelled', 'list', 'history', 'see', 'view'],
    synonyms: [
      'where are my appointments',
      'see my bookings',
      'old appointments',
      'appointment history',
      'mage appointments',
      'appointment eka balanna',
      'booking eka koheda',
    ],
    examples: [
      'Where can I see my appointments?',
      'How do I view past appointments?',
      'Where are my cancelled bookings?',
      'Show my upcoming visits',
      'Where do I find an appointment I booked?',
    ],
    answer:
      'Open the "Appointments" tab. It has three lists:\n' +
      '- "Upcoming": active appointments from today onwards.\n' +
      '- "Past": earlier or finished visits.\n' +
      '- "Cancelled": cancelled appointments.\n' +
      'Tap an appointment to see its details, status history, and the "Reschedule" or "Cancel appointment" buttons when allowed.',
    actions: [{ label: 'Open Appointments', route: '/appointments' }],
    related: ['appointment-statuses', 'reschedule-appointment', 'cancel-appointment'],
  },
  {
    id: 'reschedule-appointment',
    audience: 'patient',
    title: 'Reschedule',
    keywords: ['reschedule', 'change', 'move', 'date', 'time', 'postpone', 'another'],
    synonyms: [
      'change my appointment time',
      'move my booking',
      'change the date',
      'postpone appointment',
      'reschedule karanna',
      'wena davasakata maru karanna',
      'time eka change karanna',
      'resheduel',
      'reshedule',
      'rescedule',
    ],
    examples: [
      'How do I reschedule my appointment?',
      'Can I change the date of my booking?',
      'How do I move my appointment to another time?',
      'I want to change my appointment time',
    ],
    answer:
      '1. Open "Appointments" and tap the appointment.\n' +
      '2. Tap "Reschedule".\n' +
      '3. Choose a date, then a time (same doctor).\n' +
      '4. Check the details and tap "Confirm new time".\n' +
      'If the "Reschedule" button is not shown, the appointment can no longer be changed in the app. Please contact the clinic.',
    actions: [{ label: 'Open Appointments', route: '/appointments' }],
    related: ['cancel-appointment', 'cannot-change-appointment', 'view-appointments'],
  },
  {
    id: 'cancel-appointment',
    audience: 'patient',
    title: 'Cancel appointment',
    keywords: ['cancel', 'cancellation', 'delete', 'remove', 'appointment', 'booking'],
    synonyms: [
      'cancel my booking',
      'delete appointment',
      'remove my appointment',
      'I cannot come',
      'cancel karanna',
      'appointment eka cancel karanna',
      'booking eka ain karanna',
    ],
    examples: [
      'How do I cancel my appointment?',
      'I cannot come, how do I cancel?',
      'Can I delete a booking?',
      'How to cancel a doctor appointment',
    ],
    answer:
      '1. Open "Appointments" and tap the appointment.\n' +
      '2. Tap "Cancel appointment".\n' +
      '3. Optionally add a reason, then tap "Yes, cancel" (or "Keep appointment" to go back).\n' +
      'Cancelling cannot be undone. It moves to the "Cancelled" list. If the button is not shown, please contact the clinic.',
    actions: [{ label: 'Open Appointments', route: '/appointments' }],
    related: ['reschedule-appointment', 'cannot-change-appointment'],
  },
  {
    id: 'cannot-change-appointment',
    audience: 'patient',
    title: 'Why can I not change it?',
    keywords: ['cannot', 'cant', 'change', 'cancel', 'reschedule', 'missing', 'button', 'hours', 'late'],
    synonyms: [
      'no cancel button',
      'reschedule button missing',
      'too late to cancel',
      'can no longer be changed',
      'cancel karanna bae',
      'button eka penne naha',
    ],
    examples: [
      'Why is there no cancel button?',
      'Why can I not reschedule my appointment?',
      'It says it can no longer be changed',
      'How late can I cancel?',
    ],
    answer:
      'You can change an appointment in the app only while it is "Requested" or "Confirmed" and not too close to the start time (in this app, more than 2 hours before).\n' +
      'Otherwise the screen shows "This appointment can no longer be changed in the app. Please contact the clinic."',
    related: ['cancel-appointment', 'reschedule-appointment', 'appointment-statuses'],
  },
  {
    id: 'appointment-statuses',
    audience: 'patient',
    title: 'Appointment statuses',
    keywords: ['status', 'requested', 'confirmed', 'checked', 'consultation', 'completed', 'cancelled', 'show', 'mean'],
    synonyms: [
      'what does requested mean',
      'what is confirmed',
      'no show meaning',
      'appointment status',
      'status eka mokakda',
      'requested kiyanne',
    ],
    examples: [
      'What does Requested mean?',
      'What do the appointment statuses mean?',
      'My appointment says No show, why?',
      'What is the difference between Requested and Confirmed?',
      'What does Checked in mean?',
    ],
    answer:
      '- "Requested": you booked; the clinic has your request.\n' +
      '- "Confirmed": the clinic confirmed it.\n' +
      '- "Checked in": you checked in at reception and are in the queue.\n' +
      '- "In consultation": you are with the doctor.\n' +
      '- "Completed": the visit is finished.\n' +
      '- "Cancelled": the appointment was cancelled.\n' +
      '- "No show": you were marked as not attending.',
    actions: [{ label: 'Open Appointments', route: '/appointments' }],
    related: ['view-appointments', 'check-in', 'queue-statuses'],
  },
  {
    id: 'queue-number',
    audience: 'patient',
    title: 'My queue number',
    keywords: ['queue', 'number', 'token', 'position', 'ahead', 'live', 'turn'],
    synonyms: [
      'queue number',
      'my token',
      'my number',
      'how many ahead',
      'live queue',
      'queue eka',
      'mage number eka',
      'queue eke kiweniyada',
      'queue eka balanna',
    ],
    examples: [
      'What is my queue number?',
      'Where can I see the live queue?',
      'How many patients are ahead of me?',
      'What does my number mean?',
      'Where is my token?',
    ],
    answer:
      'On the day of your visit open the "Queue" tab (or "View live queue" on Home).\n' +
      'It shows "Your number", your doctor, how many patients are ahead ("You are next" when it is your turn soon), an "Estimated wait" and "Queue progress".\n' +
      'It updates by itself while open; you can also tap "Refresh". With no appointment today it shows "No queue today".',
    actions: [{ label: 'Open Live queue', route: '/queue' }],
    related: ['queue-statuses', 'wait-estimate', 'when-called', 'check-in'],
  },
  {
    id: 'queue-statuses',
    audience: 'patient',
    title: 'Queue statuses',
    keywords: ['queue', 'status', 'waiting', 'called', 'skipped', 'checked', 'mean'],
    synonyms: [
      'not checked in meaning',
      'what does waiting mean',
      'what does skipped mean',
      'queue status',
      'queue eke status',
      'skipped kiyanne',
    ],
    examples: [
      'What does Not checked in mean?',
      'What do the queue statuses mean?',
      'Why does my queue say Skipped?',
      'What does Waiting mean in the queue?',
    ],
    answer:
      '- "Not checked in": please check in at the reception desk.\n' +
      '- "Waiting": you are in the queue.\n' +
      '- "Called": go to the doctor\'s room now.\n' +
      '- "In consultation": you are with the doctor.\n' +
      '- "Completed": your visit today is complete.\n' +
      '- "Skipped": you missed your call. Please speak to the reception desk.',
    actions: [{ label: 'Open Live queue', route: '/queue' }],
    related: ['queue-number', 'when-called', 'check-in'],
  },
  {
    id: 'wait-estimate',
    audience: 'patient',
    title: 'Wait time estimate',
    keywords: ['wait', 'time', 'estimate', 'estimated', 'long', 'minutes', 'how'],
    synonyms: [
      'how long do I wait',
      'waiting time',
      'how long until my turn',
      'is my turn near',
      'wait karanna one keeyada',
      'kochchara welawa yanawada',
      'wait time eka',
    ],
    examples: [
      'How long will I wait?',
      'How is the wait time calculated?',
      'Is the estimated wait accurate?',
      'Why did my wait time change?',
      'When will it be my turn?',
    ],
    answer:
      'The "Estimated wait" is worked out from the number of patients ahead of you and the doctor\'s usual consultation time, rounded to 5 minutes ("About 20 min").\n' +
      'It is an estimate and may change, for example when urgent patients are seen first or someone takes longer. It shows while your status is "Waiting".',
    actions: [{ label: 'Open Live queue', route: '/queue' }],
    related: ['queue-number', 'when-called'],
  },
  {
    id: 'when-called',
    audience: 'patient',
    title: 'When I am called',
    keywords: ['called', 'call', 'turn', 'room', 'go', 'missed'],
    synonyms: [
      'my turn',
      'I was called',
      'what to do when called',
      'missed my call',
      'mage turn eka',
      'call kala',
    ],
    examples: [
      'What do I do when I am called?',
      'My status says Called',
      'What happens if I miss my call?',
      'It is my turn, where do I go?',
    ],
    answer:
      'When your status becomes "Called", the Queue tab shows "Please proceed to Dr <name>\'s room" and your phone gives a short vibration. Go to the doctor\'s room.\n' +
      'If you miss the call you may be marked "Skipped". Then please speak to the reception desk.',
    actions: [{ label: 'Open Live queue', route: '/queue' }],
    related: ['queue-statuses', 'queue-number'],
  },
  {
    id: 'check-in',
    audience: 'patient',
    title: 'Check in',
    keywords: ['check', 'checkin', 'arrive', 'reception', 'arrival', 'early'],
    synonyms: [
      'check in',
      'how to check in',
      'when to arrive',
      'reception desk',
      'check in karanna',
      'reception ekata yanna',
    ],
    examples: [
      'How do I check in?',
      'Can I check in from the app?',
      'When should I arrive?',
      'Where do I check in for my appointment?',
    ],
    answer:
      'Check-in happens at the hospital reception desk, not in the app. Please arrive 15 minutes early and check in at the reception desk.\n' +
      'After reception checks you in, your status becomes "Checked in" and your queue status "Waiting".',
    actions: [{ label: 'Open Live queue', route: '/queue' }],
    related: ['queue-number', 'appointment-statuses', 'late-arrival'],
  },
  {
    id: 'late-arrival',
    audience: 'patient',
    title: 'Running late',
    keywords: ['late', 'delay', 'delayed', 'miss', 'missed', 'arrive'],
    synonyms: ['running late', 'I will be late', 'missed my appointment', 'parakku wenawa', 'late wenawa'],
    examples: [
      'What if I am late?',
      'I am running late for my appointment',
      'I missed my appointment, what now?',
      'Will I lose my place if I am late?',
    ],
    answer:
      'Please contact your hospital. Each hospital decides how late arrivals are handled in its queue.\n' +
      'If your appointment is still more than 2 hours away, you can also reschedule it in Appointments.',
    actions: [{ label: 'Open Appointments', route: '/appointments' }],
    related: ['reschedule-appointment', 'check-in'],
  },
  {
    id: 'edit-profile',
    audience: 'patient',
    title: 'Edit my profile',
    keywords: ['profile', 'edit', 'update', 'phone', 'mobile', 'email', 'address', 'name', 'birth', 'details'],
    synonyms: [
      'change my phone number',
      'update email',
      'change address',
      'change my name',
      'personal details',
      'profile eka update karanna',
      'phone number eka maru karanna',
    ],
    examples: [
      'How do I change my phone number?',
      'Can I update my email address?',
      'How do I change my name?',
      'Can I edit my date of birth?',
      'Where are my personal details?',
    ],
    answer:
      'Open the "Profile" tab:\n' +
      '- Under "Contact details" you can edit your Mobile number, Email and Address, then tap "Save changes".\n' +
      '- Your Name, Patient number and Date of birth cannot be edited in the app. To change your name or date of birth, please contact the clinic.',
    actions: [{ label: 'Open Profile', route: '/profile' }],
    related: ['change-password', 'sign-out'],
  },
];
