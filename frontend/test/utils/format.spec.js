import { formatCardNumber, formatExpiry, formatMoney, formatPhone, keepDigits } from '../../src/utils/format';

describe('keepDigits', () => {
  it('removes everything that is not a digit and cuts to the maximum length', () => {
    expect(keepDigits('312 333-2222abc', 10)).toBe('3123332222');
    expect(keepDigits('12345', 3)).toBe('123');
  });
});

describe('formatCardNumber', () => {
  it('groups the digits by four', () => {
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242');
  });

  it('ignores letters and cuts to 19 digits', () => {
    expect(formatCardNumber('42a42')).toBe('4242');
    expect(formatCardNumber('1'.repeat(25)).replace(/ /g, '')).toHaveLength(19);
  });
});

describe('formatExpiry', () => {
  it('adds the slash after the month', () => {
    expect(formatExpiry('1')).toBe('1');
    expect(formatExpiry('12')).toBe('12');
    expect(formatExpiry('1230')).toBe('12/30');
    expect(formatExpiry('12/3099')).toBe('12/30');
  });
});

describe('formatMoney', () => {
  it('shows the amount in pesos from cents', () => {
    const text = formatMoney({ amountInCents: 11200000, currency: 'COP' });
    expect(text.replace(/\s/g, ' ')).toBe('$ 112.000');
  });
});

describe('formatPhone', () => {
  it('groups the digits as 3, 3 and the rest', () => {
    expect(formatPhone('')).toBe('');
    expect(formatPhone('31')).toBe('31');
    expect(formatPhone('3123')).toBe('312 3');
    expect(formatPhone('3123332')).toBe('312 333 2');
    expect(formatPhone('3123332222')).toBe('312 333 2222');
    expect(formatPhone('573123332222')).toBe('573 123 332222');
  });
});
