import { Result } from './result';

export const SUPPORTED_CURRENCIES = ['COP'] as const;

export type Currency = (typeof SUPPORTED_CURRENCIES)[number];

export type MoneyError =
  | { type: 'INVALID_AMOUNT'; amount: number }
  | { type: 'UNSUPPORTED_CURRENCY'; currency: string }
  | { type: 'CURRENCY_MISMATCH'; expected: Currency; received: Currency };

/**
 * Immutable amount of money, stored as an integer number of minor units
 * (cents) to avoid floating point errors.
 */
export class Money {
  private constructor(
    readonly amountInCents: number,
    readonly currency: Currency,
  ) {}

  static create(amountInCents: number, currency: string): Result<Money, MoneyError> {
    if (!isSupported(currency)) {
      return Result.err({ type: 'UNSUPPORTED_CURRENCY', currency });
    }
    if (!Number.isSafeInteger(amountInCents) || amountInCents < 0) {
      return Result.err({ type: 'INVALID_AMOUNT', amount: amountInCents });
    }
    return Result.ok(new Money(amountInCents, currency));
  }

  add(other: Money): Result<Money, MoneyError> {
    if (other.currency !== this.currency) {
      return Result.err({
        type: 'CURRENCY_MISMATCH',
        expected: this.currency,
        received: other.currency,
      });
    }
    return Money.create(this.amountInCents + other.amountInCents, this.currency);
  }

  multiply(quantity: number): Result<Money, MoneyError> {
    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      return Result.err({ type: 'INVALID_AMOUNT', amount: quantity });
    }
    return Money.create(this.amountInCents * quantity, this.currency);
  }
}

function isSupported(currency: string): currency is Currency {
  return (SUPPORTED_CURRENCIES as readonly string[]).includes(currency);
}
