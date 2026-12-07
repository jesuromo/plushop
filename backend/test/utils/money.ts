import { Currency, Money } from '../../src/shared/money';
import { unwrap } from './result';

/** Colombian pesos, expressed in cents. */
export const cop = (amountInCents: number): Money => unwrap(Money.create(amountInCents, 'COP'));

/** Only COP is supported, so a Money in another currency has to be forced to test a mismatch. */
export const dollars = (amountInCents: number): Money =>
  Object.assign(Object.create(Money.prototype) as Money, { amountInCents, currency: 'USD' as Currency });
