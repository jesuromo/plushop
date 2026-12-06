import { Currency, Money } from './money';

describe('Money', () => {
  const cop = (amountInCents: number) =>
    Money.create(amountInCents, 'COP').match(
      (money) => money,
      (error) => {
        throw new Error(error.type);
      },
    );

  const errorOf = (result: ReturnType<typeof Money.create>) =>
    result.match(
      () => undefined,
      (error) => error,
    );

  it('creates an amount in a supported currency', () => {
    expect(cop(150000)).toMatchObject({
      amountInCents: 150000,
      currency: 'COP',
    });
  });

  it('rejects unsupported currencies', () => {
    expect(errorOf(Money.create(100, 'XXX'))).toEqual({
      type: 'UNSUPPORTED_CURRENCY',
      currency: 'XXX',
    });
  });

  it.each([-1, 10.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1])('rejects the invalid amount %p', (amount) => {
    expect(errorOf(Money.create(amount, 'COP'))).toEqual({
      type: 'INVALID_AMOUNT',
      amount,
    });
  });

  it('adds amounts of the same currency', () => {
    expect(cop(100).add(cop(50))).toEqual(Money.create(150, 'COP'));
  });

  it('does not add amounts of different currencies', () => {
    // Only COP exists today, so another currency has to be forced.
    const other = { amountInCents: 50, currency: 'USD' as Currency } as Money;

    expect(errorOf(cop(100).add(other))).toEqual({
      type: 'CURRENCY_MISMATCH',
      expected: 'COP',
      received: 'USD',
    });
  });

  it('multiplies by a quantity', () => {
    expect(cop(100).multiply(3)).toEqual(Money.create(300, 'COP'));
  });

  it.each([-1, 1.5])('rejects the invalid quantity %p', (quantity) => {
    expect(errorOf(cop(100).multiply(quantity))).toEqual({
      type: 'INVALID_AMOUNT',
      amount: quantity,
    });
  });
});
