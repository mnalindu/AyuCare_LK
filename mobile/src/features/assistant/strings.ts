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
} as const;
