import type { KnowledgeEntry } from './types';

/** App-wide topics: appearance, search, offline, settings, account, the assistant itself. */
export const appEntries: KnowledgeEntry[] = [
  {
    id: 'theme',
    audience: 'everyone',
    title: 'Dark mode',
    keywords: ['dark', 'light', 'theme', 'mode', 'appearance', 'night', 'system', 'colour', 'color'],
    synonyms: [
      'dark mode',
      'night mode',
      'light mode',
      'change theme',
      'dark mode danna',
      'dark mode on karanna',
      'theme eka maru karanna',
    ],
    examples: [
      'How do I turn on dark mode?',
      'How can I switch to light mode?',
      'Where do I change the theme?',
      'Can the app follow my phone theme?',
      'How do I change the appearance?',
    ],
    answer:
      'There are three modes: System (follows your phone), Light and Dark.\n' +
      '- Tap the theme button at the top of the screen; each tap switches System > Light > Dark.\n' +
      '- Or open Profile > Settings > Appearance and choose System, Light or Dark.\n' +
      '- When signed in, the account menu (your picture at the top) also has "Theme".',
    related: ['app-version', 'search'],
  },
  {
    id: 'search',
    audience: 'everyone',
    title: 'Search doctors',
    keywords: ['search', 'find', 'doctor', 'specialty', 'service', 'specialist', 'cardiologist'],
    synonyms: [
      'find a doctor',
      'look for a specialist',
      'search doctors',
      'which doctors are available',
      'doctor kenek hoyanna',
      'doctor kenek search karanna',
    ],
    examples: [
      'How do I find a doctor?',
      'How can I search by specialty?',
      'Where can I see all doctors?',
      'How do I look for a specialist?',
      'Can I search for another hospital?',
    ],
    answer:
      'Tap the search bar ("Search doctors, specialties, services") or "Find a doctor".\n' +
      'Results are grouped into Doctors, Specialties, Services and Hospitals. Doctors come from the hospital you chose, so choose a hospital first.\n' +
      'Tap a doctor to see their specialty and usual days, then "Book" (patients only; you sign in first if needed).',
    actions: [{ label: 'Search', route: '/search' }],
    related: ['choose-hospital', 'book-appointment', 'choose-doctor-date-time'],
  },
  {
    id: 'offline',
    audience: 'everyone',
    title: 'Using the app offline',
    keywords: ['offline', 'internet', 'connection', 'network', 'data', 'wifi', 'server'],
    synonyms: [
      'no internet',
      'no connection',
      'cannot reach server',
      'app not loading',
      'internet naha',
      'offline wela',
      'data naha',
    ],
    examples: [
      'Does the app work offline?',
      'What happens when I have no internet?',
      'Why can I not save changes?',
      'It says Cannot reach the AyuCare server',
    ],
    answer:
      'When you are offline the app shows "Offline — showing last saved data" and you can still see what was loaded before.\n' +
      'Changes such as booking, cancelling or saving your profile are turned off until you connect again ("You are offline. Connect to the internet to make changes."). If a screen fails to load, tap "Retry".',
    related: ['what-is-ayucare'],
  },
  {
    id: 'change-password',
    audience: 'everyone',
    title: 'Change password',
    keywords: ['change', 'password', 'new', 'update', 'security'],
    synonyms: [
      'new password',
      'update my password',
      'password change',
      'password eka maru karanna',
      'password eka change karanna',
    ],
    examples: [
      'How do I change my password?',
      'Where can I set a new password?',
      'How to update my password',
      'It says current password is incorrect',
    ],
    answer:
      'Sign in first, then:\n' +
      '1. Open Profile > Settings > "Change password".\n' +
      '2. Enter your Current password, a New password (at least 10 characters with one number) and confirm it.\n' +
      '3. Tap "Change password". You will see "Password changed."\n' +
      'Forgot your current one? Sign out and use "Forgot password?" on the sign-in screen.',
    actions: [{ label: 'Change password', route: '/change-password' }],
    related: ['forgot-password', 'sign-out'],
  },
  {
    id: 'sign-out',
    audience: 'everyone',
    title: 'Sign out',
    keywords: ['sign', 'out', 'logout', 'log', 'exit'],
    synonyms: ['log out', 'logout', 'sign off', 'logout wenne kohomada', 'sign out karanna'],
    examples: [
      'How do I sign out?',
      'How do I log out of the app?',
      'Where is the logout button?',
      'How do I sign out of my account?',
    ],
    answer:
      'Open Profile and tap "Sign out" at the bottom, or tap your picture at the top and choose "Sign out". Confirm with "Sign out".\n' +
      'You will need your email and password to sign in again.',
    related: ['sign-in', 'switch-hospital'],
  },
  {
    id: 'image-credits',
    audience: 'everyone',
    title: 'Image credits',
    keywords: ['image', 'credits', 'photos', 'pictures', 'video', 'unsplash', 'pexels'],
    synonyms: ['photo credits', 'where are the pictures from', 'picture credits', 'photos koheda'],
    examples: [
      'Where are the image credits?',
      'Where do the photos come from?',
      'Who took the pictures in the app?',
    ],
    answer:
      'Photos and video come from Unsplash and Pexels under their free licenses. See them in Profile > About this app > "Image credits" (or "Image credits" at the bottom of the home page).',
    actions: [{ label: 'Image credits', route: '/credits' }],
    related: ['privacy-notice', 'app-version'],
  },
  {
    id: 'privacy-notice',
    audience: 'everyone',
    title: 'Privacy notice',
    keywords: ['privacy', 'notice', 'data', 'information', 'personal', 'policy'],
    synonyms: ['privacy policy', 'who can see my data', 'my information', 'privacy gana'],
    examples: [
      'Where is the privacy notice?',
      'Who can see my information?',
      'What does the app do with my data?',
      'Show me the privacy policy',
    ],
    answer:
      'Open Profile > About this app > "Privacy notice" (or "Privacy notice" at the bottom of the home page).\n' +
      'The clinic provides the final privacy notice text. For questions about your information, please contact your hospital.',
    actions: [{ label: 'Privacy notice', route: '/privacy' }],
    related: ['image-credits'],
  },
  {
    id: 'app-version',
    audience: 'everyone',
    title: 'App version',
    keywords: ['version', 'app', 'update', 'about', 'build'],
    synonyms: ['which version', 'app version', 'about this app', 'version eka'],
    examples: [
      'What version of the app do I have?',
      'Where do I see the app version?',
      'How do I check the app version?',
    ],
    answer: 'Sign in and open Profile > "About this app". The "Version" row shows the app version.',
    related: ['image-credits', 'privacy-notice'],
  },
  {
    id: 'rename-assistant',
    audience: 'everyone',
    title: 'Rename the assistant',
    keywords: ['rename', 'name', 'assistant', 'helper', 'call', 'change'],
    synonyms: ['give you a name', 'change your name', 'call you something else', 'nama maru karanna', 'oyage nama'],
    examples: [
      'Can I give you a different name?',
      'How do I rename the assistant?',
      'Can I change your name?',
      'How do I call you something else?',
    ],
    answer:
      'Yes. Open the menu in the chat header and choose "Rename assistant". Use 1 to 20 letters (spaces, - and \' are fine).',
    related: ['clear-chat'],
  },
  {
    id: 'clear-chat',
    audience: 'everyone',
    title: 'Clear chat',
    keywords: ['clear', 'chat', 'delete', 'history', 'messages', 'conversation'],
    synonyms: ['delete chat', 'remove messages', 'start over', 'chat eka clear karanna', 'messages delete karanna'],
    examples: [
      'How do I clear the chat?',
      'Can I delete our conversation?',
      'How do I remove my chat history?',
      'Can I start a new chat?',
    ],
    answer:
      'Open the menu in the chat header and choose "Clear chat". This removes the saved messages on this phone for the current hospital and account.',
    related: ['rename-assistant'],
  },
];
