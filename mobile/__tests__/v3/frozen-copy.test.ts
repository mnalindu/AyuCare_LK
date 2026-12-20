import { en, heroMessages } from '@/i18n/en';

import stored from './frozen-copy.json';

/**
 * The owner approved the text of every page before sign-in. This test fails when one of those texts is changed
 * or removed. New keys are allowed. Only steps S01 and F05 may update `frozen-copy.json`, and only for the
 * exceptions named in docs/mobile/v3/MASTER_PROMPT.md.
 */
const FROZEN_PREFIXES = ['landing.', 'auth.', 'branch.', 'search.'];

type Copy = Readonly<Record<string, string>>;

function changedKeys(approved: Copy, current: Copy): string[] {
  return Object.keys(approved).filter((key) => current[key] !== approved[key]);
}

describe('frozen copy', () => {
  const approved: Copy = stored.strings;

  it('keeps every approved landing, auth, branch and search text', () => {
    expect(changedKeys(approved, en)).toEqual([]);
  });

  it('keeps every approved hero message in the same order', () => {
    expect(heroMessages).toEqual(stored.heroMessages);
  });

  it('covers all four groups of pages before sign-in', () => {
    for (const prefix of FROZEN_PREFIXES) {
      expect(Object.keys(approved).some((key) => key.startsWith(prefix))).toBe(true);
    }
    expect(Object.keys(approved).every((key) => FROZEN_PREFIXES.some((prefix) => key.startsWith(prefix)))).toBe(true);
  });

  it('reports a changed text and a removed text, but allows a new one', () => {
    const before = { 'auth.title': 'Sign in', 'landing.a': 'A', 'search.b': 'B' };
    const after = { 'auth.title': 'Log in', 'landing.a': 'A', 'landing.new': 'New' };
    expect(changedKeys(before, after)).toEqual(['auth.title', 'search.b']);
  });
});
