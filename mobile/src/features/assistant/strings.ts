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
} as const;
