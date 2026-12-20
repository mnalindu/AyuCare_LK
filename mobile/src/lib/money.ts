/** `150000` -> `LKR 1,500.00`. Works on whole cents only, so no rounding can happen. */
export function formatLkr(cents: number): string {
  if (!Number.isSafeInteger(cents)) throw new RangeError('Money must be whole cents');
  const abs = Math.abs(cents);
  const rupees = String(Math.trunc(abs / 100)).replace(/\B(?=(\d{3})+$)/g, ',');
  return `${cents < 0 ? '-' : ''}LKR ${rupees}.${String(abs % 100).padStart(2, '0')}`;
}
