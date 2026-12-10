import { t } from '@/i18n';
import { formatPhone, initials, isValidSriLankanMobile, roundWaitMinutes, stripDoctorTitle } from '@/lib/format';

describe('format helpers', () => {
  it('rounds wait estimates to 5 minutes', () => {
    expect(roundWaitMinutes(0)).toBe(0);
    expect(roundWaitMinutes(2)).toBe(5);
    expect(roundWaitMinutes(22)).toBe(20);
    expect(roundWaitMinutes(23)).toBe(25);
  });

  it('builds initials without the doctor title', () => {
    expect(initials('Dr. Anjali Perera')).toBe('AP');
    expect(stripDoctorTitle('Dr Anjali Perera')).toBe('Anjali Perera');
  });

  it('validates and formats Sri Lankan mobile numbers', () => {
    expect(isValidSriLankanMobile('070 000 0001')).toBe(true);
    expect(isValidSriLankanMobile('+94 70 000 0001')).toBe(true);
    expect(isValidSriLankanMobile('011 234 5678')).toBe(false);
    expect(formatPhone('+94700000001')).toBe('070 000 0001');
  });

  it('interpolates i18n strings', () => {
    expect(t('queue.ahead.other', { count: 3 })).toBe('3 patients ahead');
    expect(t('common.dr', { name: 'Perera' })).toBe('Dr Perera');
  });
});
