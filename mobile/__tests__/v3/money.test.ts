import { formatLkr } from '@/lib/money';

describe('formatLkr', () => {
  it.each([
    [0, 'LKR 0.00'],
    [5, 'LKR 0.05'],
    [150000, 'LKR 1,500.00'],
    [123456789, 'LKR 1,234,567.89'],
    [-2550, '-LKR 25.50'],
    [99999999999999, 'LKR 999,999,999,999.99'],
  ])('%s cents -> %s', (cents, text) => expect(formatLkr(cents)).toBe(text));

  it('refuses anything that is not whole cents instead of showing a wrong amount', () => {
    for (const bad of [10.5, Number.NaN, Number.POSITIVE_INFINITY]) expect(() => formatLkr(bad)).toThrow(RangeError);
  });
});
