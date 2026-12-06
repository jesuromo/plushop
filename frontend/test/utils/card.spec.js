import { detectBrand, isValidCardNumber, isValidExpiry } from '../../src/utils/card';

describe('detectBrand', () => {
  it.each([
    ['4242 4242 4242 4242', 'VISA'],
    ['5555 5555 5555 4444', 'MASTERCARD'],
    ['2221 0000 0000 0009', 'MASTERCARD'],
    ['3782 822463 10005', null],
    ['', null],
  ])('%s is %s', (number, brand) => {
    expect(detectBrand(number)).toBe(brand);
  });
});

describe('isValidCardNumber', () => {
  it('accepts numbers that pass the Luhn check', () => {
    expect(isValidCardNumber('4242 4242 4242 4242')).toBe(true);
    expect(isValidCardNumber('4111111111111111')).toBe(true);
  });

  it('rejects a wrong checksum', () => {
    expect(isValidCardNumber('4242 4242 4242 4241')).toBe(false);
  });

  it('rejects numbers that are too short or too long', () => {
    expect(isValidCardNumber('4242')).toBe(false);
    expect(isValidCardNumber('4'.repeat(20))).toBe(false);
  });
});

describe('isValidExpiry', () => {
  beforeAll(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-06-15T12:00:00Z'));
  });
  afterAll(() => jest.useRealTimers());

  it('accepts the current month and later dates', () => {
    expect(isValidExpiry('06/26')).toBe(true);
    expect(isValidExpiry('01/27')).toBe(true);
  });

  it('rejects past dates', () => {
    expect(isValidExpiry('05/26')).toBe(false);
    expect(isValidExpiry('12/25')).toBe(false);
  });

  it('rejects a wrong format or month', () => {
    expect(isValidExpiry('6/26')).toBe(false);
    expect(isValidExpiry('13/30')).toBe(false);
    expect(isValidExpiry('00/30')).toBe(false);
    expect(isValidExpiry('')).toBe(false);
  });
});
