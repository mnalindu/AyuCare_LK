import type { KnowledgeEntry } from './types';

/** What this app does not do: medical advice and features that are not built. */
export const boundaryEntries: KnowledgeEntry[] = [
  {
    id: 'medical-questions',
    audience: 'everyone',
    title: 'Medical questions',
    keywords: ['medical', 'health', 'advice', 'symptoms', 'diagnosis', 'treatment', 'question'],
    synonyms: [
      'health question',
      'ask a doctor',
      'medical advice',
      'what is wrong with me',
      'leda gana prashnayak',
      'beheth gana',
    ],
    examples: [
      'Who do I contact for medical questions?',
      'Can you give me medical advice?',
      'Can I ask a health question here?',
      'Can the app tell me what illness I have?',
    ],
    answer:
      'This app does not give medical advice. Please speak to your doctor or contact your hospital directly.\n' +
      'If you are a patient you can book an appointment to see a doctor.',
    related: ['book-appointment', 'book-signed-out'],
  },
  {
    id: 'billing',
    feature: 'bills',
    audience: 'everyone',
    title: 'Bills and payments',
    keywords: ['bill', 'billing', 'payment', 'pay', 'fee', 'invoice', 'charges', 'price', 'cost'],
    synonyms: ['pay online', 'channelling fee', 'how much does it cost', 'gewanna', 'bill eka', 'salli gewanna'],
    examples: [
      'How do I pay my bill?',
      'Can I pay for my appointment in the app?',
      'How much is the channelling fee?',
      'Where can I see my invoices?',
    ],
    answer:
      'Bills and payments are not available in this app. Please ask your hospital reception about fees and payment.',
    related: ['medical-questions'],
  },
  {
    id: 'pharmacy',
    feature: 'pharmacy',
    audience: 'everyone',
    title: 'Pharmacy and medicines',
    keywords: ['pharmacy', 'medicine', 'medicines', 'prescription', 'drugs', 'dispensary', 'order'],
    synonyms: ['order medicine', 'my prescription', 'buy drugs', 'beheth ganna', 'pharmacy eka'],
    examples: [
      'Can I order medicines in the app?',
      'Where is my prescription?',
      'Does the app have a pharmacy?',
      'How do I get my medicine?',
    ],
    answer:
      'Pharmacy, medicines and prescriptions are not available in this app. Please contact your hospital or its pharmacy.',
    related: ['medical-questions'],
  },
  {
    id: 'lab-reports',
    feature: 'labs',
    audience: 'everyone',
    title: 'Lab reports',
    keywords: ['lab', 'report', 'reports', 'test', 'results', 'blood', 'scan'],
    synonyms: ['test results', 'blood report', 'my reports', 'report eka', 'lab report eka balanna'],
    examples: [
      'Where are my lab reports?',
      'Can I see my test results?',
      'How do I download my blood report?',
      'Can I view scan results in the app?',
    ],
    answer: 'Lab reports and test results are not available in this app. Please contact your hospital.',
    related: ['health-records'],
  },
  {
    id: 'health-records',
    audience: 'everyone',
    title: 'Health records',
    keywords: ['records', 'record', 'medical', 'history', 'health', 'file'],
    synonyms: ['my medical records', 'health history', 'medical file', 'mage records'],
    examples: [
      'Can I see my health records?',
      'Where is my medical history?',
      'How do I view my medical file?',
    ],
    answer: 'Health records access is marked "Coming soon". It is not available in this app yet. Please contact your hospital.',
    related: ['lab-reports'],
  },
  {
    id: 'notifications',
    audience: 'everyone',
    title: 'Notifications',
    keywords: ['notifications', 'notification', 'reminder', 'reminders', 'alert', 'sms', 'push'],
    synonyms: ['appointment reminder', 'get alerts', 'turn on notifications', 'notification on karanna'],
    examples: [
      'How do I turn on notifications?',
      'Will I get a reminder for my appointment?',
      'Can the app send me alerts?',
      'Do I get an SMS when it is my turn?',
    ],
    answer:
      'Notifications are marked "Coming soon" in Profile > Settings and are not available yet.\n' +
      'Patients: on the day of your visit, keep the Queue tab open: it updates by itself and your phone vibrates when you are called.',
    related: ['queue-number', 'when-called'],
  },
  {
    id: 'language',
    audience: 'everyone',
    title: 'Language',
    keywords: ['language', 'sinhala', 'tamil', 'english', 'translate'],
    synonyms: ['change language', 'sinhala walin', 'tamil language', 'bhashawa maru karanna'],
    examples: [
      'Can I use the app in Sinhala?',
      'How do I change the language?',
      'Is the app available in Tamil?',
    ],
    answer: 'The app is in English only for now. There is no language setting yet.',
    related: ['theme'],
  },
];
