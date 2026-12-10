import { consultationBaseline, remainingMinutes, waitMinutes } from '../src/queue/prediction';

describe('rule-based queue prediction', () => {
  it('uses configurable fallback until there are three valid recent durations', () => {
    expect(consultationBaseline([10, 20], 18)).toEqual({ baselineMinutes: 18, basis: 'fallback', sampleCount: 2 });
    expect(consultationBaseline([10, 20, 30, -1, 300], 18)).toEqual({ baselineMinutes: 20, basis: 'doctor_median', sampleCount: 3 });
    expect(consultationBaseline([10, 20, 30, 40], 18).baselineMinutes).toBe(25);
  });
  it('combines waiting-ahead count with non-negative active remaining time', () => {
    const now = new Date('2027-01-13T09:10:00.000Z');
    expect(remainingMinutes(new Date('2027-01-13T09:00:00.000Z'), 20, now)).toBe(10);
    expect(remainingMinutes(new Date('2027-01-13T08:00:00.000Z'), 20, now)).toBe(0);
    expect(remainingMinutes(null, 20, now, true)).toBe(20);
    expect(waitMinutes(2, 20, 10)).toBe(50);
    expect(waitMinutes(0, 20, 0)).toBe(0);
  });
});
