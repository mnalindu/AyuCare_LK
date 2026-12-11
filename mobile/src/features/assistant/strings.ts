/**
 * Assistant UI strings. Kept here (not in `src/i18n/en.ts`, which is frozen) so the assistant
 * is added without touching existing files.
 */
export const assistantStrings = {
  defaultName: 'Ayu',
  name: {
    empty: 'Please enter a name for your helper.',
    tooLong: 'Please use 20 characters or fewer.',
    invalidChars: "Please use letters, spaces, hyphens (-) or apostrophes (') only.",
  },
  launcher: {
    a11yLabel: (name: string) => `Open help assistant ${name}`,
    a11yHint: 'Drag up or down to move it.',
    intro: (name: string) => `Hi, I'm ${name}! Need help? Tap me.`,
    introDismiss: 'Dismiss greeting',
  },
  chat: {
    a11yPanel: (name: string) => `Chat with ${name}`,
    subtitle: 'Here to help with AyuCare',
    welcome: (name: string) =>
      `Hi, I'm ${name}, your AyuCare helper. Ask me about appointments, your queue, or how to use the app.`,
    renamed: (name: string) => `Nice to meet you! I'm ${name} now.`,
    close: 'Close chat',
    menu: 'Chat options',
    menuRename: 'Rename assistant',
    menuClear: 'Clear chat',
    menuAbout: 'About the assistant',
    inputLabel: 'Message',
    inputPlaceholder: 'Ask a question',
    send: 'Send message',
    counter: (used: number, max: number) => `${used}/${max}`,
    typing: (name: string) => `${name} is typing`,
    you: 'You',
    sentAt: (time: string) => `Sent ${time}`,
    timestampHint: 'Long press to show the time',
    quickTopics: 'Suggested questions',
    call: (number: string) => `Call ${number}`,
    renameTitle: 'Rename assistant',
    renameLabel: 'Helper name',
    renameHelper: 'Up to 20 letters. Spaces, hyphens and apostrophes are fine.',
    save: 'Save',
    cancel: 'Cancel',
    clearTitle: 'Clear chat?',
    clearBody: (name: string) => `This removes all your messages with ${name} from this phone.`,
    clearConfirm: 'Clear chat',
    aboutTitle: 'About the assistant',
    aboutBody: (name: string) =>
      `${name} answers from AyuCare's own help content and, when you are signed in, your own appointments and queue on this phone. ` +
      `${name} does not give medical advice. For health questions, please speak to your doctor or the hospital.`,
    aboutOffline: 'It works offline, right here on your phone. Your messages stay on this phone.',
    aboutRemote:
      "When you are online it may ask your hospital's AyuCare server for help with an answer. Safety checks always run on your phone.",
    gotIt: 'Got it',
  },
  /** Topic chips under the welcome message and in the quick row (product requirement). */
  starterChips: {
    signedOut: ['Choose hospital', 'How to sign in', 'What is AyuCare'],
    patient: ['Book appointment', 'My next appointment', 'My queue'],
    doctor: ["Today's summary", 'Call next patient', 'My schedule'],
  },
} as const;
