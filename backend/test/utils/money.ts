import { Money } from '../../src/shared/money';
import { unwrap } from './result';

/** Colombian pesos, expressed in cents. */
export const cop = (amountInCents: number): Money => unwrap(Money.create(amountInCents, 'COP'));
