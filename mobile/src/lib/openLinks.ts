import { Linking } from 'react-native';

import type { BranchInfo } from '@/types';

/** One number and nothing else: an optional country code, an area code that may be in brackets, then digits. */
const ONE_NUMBER = /^(\+\d{1,3}[\s-]*)?(\(\d{1,4}\))?[\d\s.-]+$/;

/**
 * `tel:` link of the first number in the text. `null` unless it is clearly one number: calling nobody is
 * better than calling a wrong number, and the text itself stays on the page.
 */
export function callUrl(phone: string | null): string | null {
  const [first = ''] = (phone ?? '').split(/[/,;\n]|\s-\s|\bext\b/i);
  const text = first
    .trim()
    .replace(/^00/, '+')
    .replace(/^(\+\d{1,3}\s*)\(0\)/, '$1');
  if (!ONE_NUMBER.test(text)) return null;
  const digits = text.replace(/\D/g, '');
  const international = text.startsWith('+');
  // Short numbers such as 1990, or at most ten digits inside Sri Lanka.
  if (digits.length < (international ? 8 : 3) || digits.length > (international ? 15 : 10)) return null;
  return `tel:${international ? '+' : ''}${digits}`;
}

export function mailUrl(email: string | null): string | null {
  const address = email?.trim() ?? '';
  return /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(address) ? `mailto:${address}` : null;
}

type Place = Pick<BranchInfo, 'name' | 'location'> & { address: string | null };

/** Opens the maps app of the phone. Only the place of the hospital goes into the link, nothing about the patient. */
export function directionsUrl({ name, address, location }: Place, os: string): string | null {
  const point = location ? `${location.latitude},${location.longitude}` : null;
  const text = encodeURIComponent(address?.trim() ?? '');
  if (!point && !text) return null;
  if (os !== 'android') return `https://maps.apple.com/?daddr=${point ?? text}`;
  // Brackets would end the label.
  return point ? `geo:${point}?q=${point}(${encodeURIComponent(name.replace(/[()]/g, ' '))})` : `geo:0,0?q=${text}`;
}

/** `false` when the phone has no app for this link. */
export async function openLink(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
