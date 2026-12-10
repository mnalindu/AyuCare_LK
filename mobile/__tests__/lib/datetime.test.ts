import {
  addDays,
  ageOn,
  daysBetween,
  formatDate,
  formatTime12,
  formatTimestampTime,
  isValidIsoDate,
  nowTimeColombo,
  relativeDayLabel,
  todayColombo,
  weekRange,
} from '@/lib/datetime';

describe('datetime (Asia/Colombo)', () => {
  it('formats 12-hour times including midnight and noon', () => {
    expect(formatTime12('14:30')).toBe('02:30 PM');
    expect(formatTime12('00:05')).toBe('12:05 AM');
    expect(formatTime12('12:00')).toBe('12:00 PM');
    expect(formatTime12('09:30')).toBe('09:30 AM');
    expect(formatTime12('23:59')).toBe('11:59 PM');
  });

  it('rolls over to the next Colombo day at 18:30 UTC', () => {
    expect(todayColombo(new Date('2026-12-10T18:29:00Z'))).toBe('2026-12-10');
    expect(todayColombo(new Date('2026-12-10T18:30:00Z'))).toBe('2026-12-11');
    expect(nowTimeColombo(new Date('2026-12-10T18:30:00Z'))).toBe('00:00');
  });

  it('handles month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(daysBetween('2026-12-10', '2026-12-24')).toBe(14);
  });

  it('computes a Monday to Sunday week', () => {
    expect(weekRange('2026-12-10')).toEqual({ from: '2026-12-07', to: '2026-12-13' });
    expect(weekRange('2026-12-13')).toEqual({ from: '2026-12-07', to: '2026-12-13' });
  });

  it('formats dates', () => {
    expect(formatDate('2026-12-10', 'medium')).toBe('Thu, 10 Dec 2026');
    expect(formatDate('2026-12-10', 'long')).toBe('Thursday, 10 Dec 2026');
    expect(formatDate('2026-12-10', 'short')).toBe('10 Dec');
    expect(relativeDayLabel('2026-12-11', '2026-12-10')).toBe('Tomorrow');
  });

  it('formats an ISO timestamp in Colombo time', () => {
    expect(formatTimestampTime('2026-12-10T05:12:00Z')).toBe('10:42 AM');
  });

  it('computes age and validates dates', () => {
    expect(ageOn('1988-04-17', '2026-04-16')).toBe(37);
    expect(ageOn('1988-04-17', '2026-04-17')).toBe(38);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-02-28')).toBe(true);
  });
});
