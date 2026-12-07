import { isValidQuantity, validateCheckout } from '../../src/utils/validation';

const validCard = { number: '4242 4242 4242 4242', expiry: '12/99', cvc: '123', holder: 'Test Card' };
const validForm = {
  name: 'Jesus Rojas',
  email: 'test@test.com',
  phone: '3123332222',
  address: 'KR 23 N 33 12',
  city: 'Bogota',
};

describe('validateCheckout', () => {
  it('returns no errors for valid data', () => {
    expect(validateCheckout(validCard, validForm)).toEqual({});
  });

  it('returns an error for every empty field', () => {
    const empty = { number: '', expiry: '', cvc: '', holder: '' };
    const emptyForm = { name: '', email: '', phone: '', address: '', city: '' };
    expect(Object.keys(validateCheckout(empty, emptyForm)).sort()).toEqual(
      ['address', 'city', 'cvc', 'email', 'expiry', 'holder', 'name', 'number', 'phone'].sort(),
    );
  });

  it('rejects a card that is not Visa or MasterCard', () => {
    const errors = validateCheckout({ ...validCard, number: '3782 822463 10005' }, validForm);
    expect(errors.number).toBe('Only Visa and MasterCard are accepted');
  });

  it('rejects a card number with a wrong checksum', () => {
    const errors = validateCheckout({ ...validCard, number: '4242 4242 4242 4241' }, validForm);
    expect(errors.number).toBe('Enter a valid card number');
  });

  it('rejects a name with numbers', () => {
    expect(validateCheckout(validCard, { ...validForm, name: 'Jesus 2' }).name).toBe(
      'Numbers are not allowed',
    );
  });

  it('rejects a wrong email', () => {
    expect(validateCheckout(validCard, { ...validForm, email: 'test@test' }).email).toBeDefined();
  });

  it('accepts only phones with 7 to 15 digits', () => {
    expect(validateCheckout(validCard, { ...validForm, phone: '123456' }).phone).toBe('Enter 7 to 15 digits');
    expect(validateCheckout(validCard, { ...validForm, phone: '1'.repeat(16) }).phone).toBe(
      'Enter 7 to 15 digits',
    );
    expect(validateCheckout(validCard, { ...validForm, phone: '1234567' }).phone).toBeUndefined();
    expect(validateCheckout(validCard, { ...validForm, phone: '1'.repeat(15) }).phone).toBeUndefined();
  });

  it('rejects a cvc that does not have 3 digits', () => {
    expect(validateCheckout({ ...validCard, cvc: '12' }, validForm).cvc).toBe('3 digits');
  });
});

describe('isValidQuantity', () => {
  it('accepts a whole number from 1 to the stock', () => {
    expect(isValidQuantity(1, 3)).toBe(true);
    expect(isValidQuantity(3, 3)).toBe(true);
  });

  it('rejects zero, more than the stock, decimals and empty values', () => {
    [0, 4, 1.5, '', '2', undefined].forEach((quantity) => expect(isValidQuantity(quantity, 3)).toBe(false));
  });
});
