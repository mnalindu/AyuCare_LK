import type { KnowledgeEntry } from './types';

/** Getting started: what AyuCare is, hospitals and branches, signing in, accounts. */
export const gettingStartedEntries: KnowledgeEntry[] = [
  {
    id: 'what-is-ayucare',
    audience: 'everyone',
    title: 'What is AyuCare?',
    keywords: ['ayucare', 'about', 'app', 'what'],
    synonyms: ['what is this app', 'what does this app do', 'about ayucare', 'me app eka mokakda', 'app eka gana'],
    examples: [
      'What is AyuCare?',
      'What can I do with this app?',
      'What is this app for?',
      'Tell me about AyuCare',
      'Who uses AyuCare?',
    ],
    answer:
      'AyuCare connects you to the hospital branch you choose. Your appointments and queue status come straight from that hospital.\n' +
      'Patients can book, reschedule and cancel appointments and follow the live queue on the day.\n' +
      'Doctors can see today, their appointments, their queue and their schedule.',
    actions: [{ label: 'Choose hospital', route: '/branch-picker' }],
    related: ['choose-hospital', 'sign-in', 'create-account'],
  },
  {
    id: 'choose-hospital',
    audience: 'everyone',
    title: 'Choose hospital',
    keywords: ['hospital', 'branch', 'choose', 'select', 'pick', 'clinic'],
    synonyms: [
      'choose hospital',
      'select branch',
      'pick a clinic',
      'which hospital',
      'set my hospital',
      'hospital eka select karanna',
      'branch eka thoranna',
      'hospital eka thoranne kohomada',
    ],
    examples: [
      'How do I choose my hospital?',
      'How do I select a branch?',
      'Where do I pick the clinic?',
      'Which hospital am I using?',
      'How to set my hospital branch',
    ],
    answer:
      'Every account belongs to one hospital branch, so choose it first:\n' +
      '1. Tap "Choose hospital" (or the hospital chip at the top of the screen).\n' +
      '2. Choose a hospital. You can search by hospital, branch or city.\n' +
      '3. Choose a branch.\n' +
      'Your appointments and queue come from that branch. You can see the current one in Profile > Settings > Hospital.',
    actions: [{ label: 'Choose hospital', route: '/branch-picker' }],
    related: ['switch-hospital', 'sign-in'],
  },
  {
    id: 'switch-hospital',
    audience: 'everyone',
    title: 'Switch hospital',
    keywords: ['switch', 'change', 'hospital', 'branch', 'another', 'other'],
    synonyms: [
      'change hospital',
      'switch branch',
      'use another hospital',
      'more than one hospital',
      'different branch',
      'hospital eka maru karanna',
      'branch eka change karanna',
      'wena hospital ekak',
    ],
    examples: [
      'How do I switch hospital?',
      'Can I change my branch?',
      'Can I use more than one hospital?',
      'Why was I signed out when I changed hospital?',
      'How do I move to another branch?',
    ],
    answer:
      'You can switch hospital at any time:\n' +
      '1. Tap your account picture at the top and choose "Switch hospital" (or Profile > Settings > "Switch hospital").\n' +
      '2. Choose the new hospital and branch.\n' +
      '3. If you are signed in, confirm "Sign out and switch".\n' +
      'Each branch keeps its own records, so switching signs you out of the old branch. Sign in to the new branch next; you may need an account there too.',
    actions: [{ label: 'Choose hospital', route: '/branch-picker' }],
    related: ['choose-hospital', 'sign-in', 'create-account'],
  },
  {
    id: 'sign-in',
    audience: 'signedOut',
    title: 'Sign in',
    keywords: ['sign', 'login', 'log', 'signin', 'account', 'patient', 'doctor'],
    synonyms: [
      'sign in',
      'log in',
      'login',
      'how to login',
      'doctor login',
      'patient login',
      'login wenne kohomada',
      'sign in karanna',
      'account ekata yanna',
    ],
    examples: [
      'How do I sign in?',
      'How do I log in as a doctor?',
      'Where is the login?',
      'How do I sign in as a patient?',
      'I cannot sign in',
    ],
    answer:
      '1. Choose your hospital first (the sign-in screen shows "Signing in to" your branch; tap "Change" to pick another).\n' +
      '2. Choose "Patient" or "Doctor" at the top.\n' +
      '3. Enter your Email and Password, then tap "Sign in".\n' +
      'Doctors use the same account as the staff web portal. If it says "Email or password is incorrect.", check both, or tap "Forgot password?".',
    actions: [
      { label: 'Sign in', route: '/sign-in' },
      { label: 'Choose hospital', route: '/branch-picker' },
    ],
    related: ['create-account', 'forgot-password', 'choose-hospital'],
  },
  {
    id: 'create-account',
    audience: 'signedOut',
    title: 'Create patient account',
    keywords: ['create', 'register', 'account', 'signup', 'new', 'claim', 'patient', 'number'],
    synonyms: [
      'sign up',
      'register',
      'new account',
      'get an account',
      'claim my record',
      'patient number',
      'account ekak hadanna',
      'register wenna',
      'account ekak ganna',
    ],
    examples: [
      'How do I create an account?',
      'How do I register?',
      'How do I get an account?',
      'Where do I find my patient number?',
      'Can I sign up as a new patient?',
    ],
    answer:
      'First the hospital reception registers you. Then link your record in the app:\n' +
      '1. On the sign-in screen choose "Patient" and tap "Create patient account".\n' +
      '2. Step 1, "Verify your clinic record": enter your Patient number (on your clinic card), Date of birth and Mobile number, then tap "Verify".\n' +
      '3. Step 2: enter your Email and a Password (at least 10 characters with one number), confirm it, and tap "Create account".\n' +
      'Then sign in. If verification fails, please check with the clinic reception.',
    actions: [{ label: 'Create patient account', route: '/register' }],
    related: ['sign-in', 'forgot-password'],
  },
  {
    id: 'forgot-password',
    audience: 'signedOut',
    title: 'Forgot password',
    keywords: ['forgot', 'reset', 'password', 'lost', 'remember'],
    synonyms: [
      'forgot password',
      'reset password',
      'lost my password',
      'cannot remember password',
      'password eka amathaka una',
      'password eka reset karanna',
    ],
    examples: [
      'I forgot my password',
      'How do I reset my password?',
      'I cannot remember my password',
      'What do I do if I lost my password?',
    ],
    answer:
      '1. On the sign-in screen tap "Forgot password?".\n' +
      '2. Enter the email you use for AyuCare.\n' +
      '3. Tap "Send instructions".\n' +
      'If the details match, you will receive instructions.',
    actions: [{ label: 'Reset password', route: '/forgot-password' }],
    related: ['sign-in', 'change-password'],
  },
  {
    id: 'book-signed-out',
    audience: 'signedOut',
    title: 'Book without an account?',
    keywords: ['book', 'appointment', 'booking', 'channel', 'visit'],
    synonyms: [
      'make an appointment',
      'book a doctor',
      'channel a doctor',
      'booking karanna',
      'appointment ekak ganna',
      'doctor kenek channel karanna',
    ],
    examples: [
      'How do I book an appointment?',
      'Can I book without signing in?',
      'How do I channel a doctor?',
      'I want to make an appointment',
    ],
    answer:
      'Booking is for signed-in patients:\n' +
      '1. Tap "Book an appointment" (or "Choose hospital" first).\n' +
      '2. Choose your hospital and branch.\n' +
      '3. Sign in as a Patient (or tap "Create patient account" if you are new).\n' +
      '4. Then follow the booking steps: doctor, date, time, reason, review.',
    actions: [
      { label: 'Sign in', route: '/sign-in' },
      { label: 'Find a doctor', route: '/search' },
    ],
    related: ['sign-in', 'create-account', 'search'],
  },
  {
    id: 'manage-signed-out',
    audience: 'signedOut',
    title: 'Manage my appointments',
    keywords: ['cancel', 'cancellation', 'reschedule', 'change', 'move', 'my', 'appointments', 'upcoming', 'past'],
    synonyms: [
      'cancel my booking',
      'cancel my appointment',
      'change my appointment',
      'see my appointments',
      'cancel karanna',
      'appointment eka cancel karanna',
      'appointment eka wenas karanna',
      'reschedule karanna',
    ],
    examples: [
      'How do I cancel my appointment?',
      'How can I reschedule my booking?',
      'Where can I see my appointments?',
      'I need to change my appointment time',
    ],
    answer:
      'Your appointments are inside your patient account:\n' +
      '1. Sign in as a Patient at the hospital branch where you booked.\n' +
      '2. Open "Appointments" and tap the appointment.\n' +
      '3. Use "Reschedule" or "Cancel appointment" if the clinic still allows changes.',
    actions: [{ label: 'Sign in', route: '/sign-in' }],
    related: ['sign-in', 'switch-hospital', 'book-signed-out'],
  },
];
