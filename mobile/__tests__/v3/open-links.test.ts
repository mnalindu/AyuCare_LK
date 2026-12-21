import { Linking } from 'react-native';

import { callUrl, directionsUrl, mailUrl, openLink } from '@/lib/openLinks';

afterEach(() => jest.restoreAllMocks());

describe('call and email links', () => {
  it('keeps only what can be dialled', () => {
    expect(callUrl('011 000 0001')).toBe('tel:0110000001');
    expect(callUrl('+94 (11) 000-0001')).toBe('tel:+94110000001');
    expect(callUrl('1990')).toBe('tel:1990');
  });

  it('uses the first number when the hospital wrote more than one', () => {
    expect(callUrl('011 000 0001 / 011 000 0002')).toBe('tel:0110000001');
    expect(callUrl('011 000 0001, 2')).toBe('tel:0110000001');
  });

  it('does not add an extension to the number', () => {
    expect(callUrl('011 000 0001 ext 23')).toBe('tel:0110000001');
  });

  it('never joins other digits to the number', () => {
    expect(callUrl('+94 (0)11 000 0001')).toBe('tel:+94110000001');
    expect(callUrl('0094 11 000 0001')).toBe('tel:+94110000001');
    expect(callUrl('(011) 000 0001')).toBe('tel:0110000001');
    expect(callUrl('011 000 0001 - 011 000 0002')).toBe('tel:0110000001');
    expect(callUrl('011 000 0001\n011 000 0002')).toBe('tel:0110000001');
    for (const text of ['1990 (24 hours)', '1990 (24)', '011 000 0001 (24 hours)', '24 hours: 011 000 0001', '011 000 0001 011 000 0002']) {
      expect({ text, url: callUrl(text) }).toEqual({ text, url: null });
    }
  });

  it('gives no link when there is nothing to call or write to', () => {
    for (const value of [null, '', '  ', 'ask at the desk', '12']) expect(callUrl(value)).toBeNull();
    for (const value of [null, '', 'reception', 'a@b', 'a b@example.com', 'a@example.com?bcc=x@example.com'])
      expect(mailUrl(value)).toBeNull();
  });

  it('makes an email link', () => {
    expect(mailUrl(' desk@example.com ')).toBe('mailto:desk@example.com');
  });
});

describe('directions', () => {
  const location = { latitude: 6.9, longitude: 79.95 };

  it('uses the coordinates first', () => {
    const input = { name: 'Sample (Main)', address: 'Sample Road 1', location };
    expect(directionsUrl(input, 'android')).toBe('geo:6.9,79.95?q=6.9,79.95(Sample%20%20Main%20)');
    expect(directionsUrl(input, 'ios')).toBe('https://maps.apple.com/?daddr=6.9,79.95');
  });

  it('uses the address when there are no coordinates', () => {
    const input = { name: 'Sample', address: 'No 1, Road & Lane', location: null };
    expect(directionsUrl(input, 'android')).toBe('geo:0,0?q=No%201%2C%20Road%20%26%20Lane');
    expect(directionsUrl(input, 'ios')).toBe('https://maps.apple.com/?daddr=No%201%2C%20Road%20%26%20Lane');
  });

  it('gives no link without both', () => {
    expect(directionsUrl({ name: 'Sample', address: null, location: null }, 'android')).toBeNull();
    expect(directionsUrl({ name: 'Sample', address: ' ', location: null }, 'ios')).toBeNull();
  });
});

describe('openLink', () => {
  it('tells if the phone could open it', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('no app'));
    await expect(openLink('tel:1990')).resolves.toBe(true);
    await expect(openLink('tel:1990')).resolves.toBe(false);
    expect(open).toHaveBeenCalledTimes(2);
  });
});
