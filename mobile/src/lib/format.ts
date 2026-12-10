/** Display helpers. */

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

export function lastName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts[parts.length - 1] ?? fullName;
}

/** Strips a leading "Dr" / "Dr." title so it is never shown twice. */
export function stripDoctorTitle(name: string): string {
  return name.replace(/^dr\.?\s+/i, '').trim();
}

export function initials(fullName: string): string {
  const parts = stripDoctorTitle(fullName).split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

/** Rounds a wait estimate to the nearest 5 minutes, minimum 5. */
export function roundWaitMinutes(minutes: number): number {
  if (minutes <= 0) return 0;
  return Math.max(5, Math.round(minutes / 5) * 5);
}

/** Normalises a Sri Lankan mobile number to `07X XXX XXXX` for display. */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const local = digits.startsWith('94') && digits.length === 11 ? `0${digits.slice(2)}` : digits;
  if (local.length !== 10) return phone;
  return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
}

/** Valid Sri Lankan mobile: 07X XXX XXXX, optionally +94 / 94 prefix, spaces or dashes allowed. */
export function isValidSriLankanMobile(phone: string): boolean {
  const digits = phone.replace(/[\s-]/g, '');
  return /^(?:\+94|94|0)7\d{8}$/.test(digits);
}
