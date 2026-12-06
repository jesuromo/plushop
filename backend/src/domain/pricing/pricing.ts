import { Money, MoneyError } from '../../shared/money';
import { Result } from '../../shared/result';
import { TransactionItem } from '../transaction/transaction-item';

export interface Fees {
  serviceFee: Money;
  deliveryFee: Money;
}

export type PricingError = MoneyError | { type: 'NO_ITEMS' };

/** What a purchase costs. The total is always derived from the three amounts, never stored. */
export class Pricing {
  private constructor(
    readonly basePrice: Money,
    readonly serviceFee: Money,
    readonly deliveryFee: Money,
    readonly total: Money,
  ) {}

  static create(basePrice: Money, serviceFee: Money, deliveryFee: Money): Result<Pricing, MoneyError> {
    return basePrice
      .add(serviceFee)
      .andThen((subtotal) => subtotal.add(deliveryFee))
      .map((total) => new Pricing(basePrice, serviceFee, deliveryFee, total));
  }

  /** The products add up line by line; the fees are charged once per purchase. */
  static calculate(items: readonly TransactionItem[], fees: Fees): Result<Pricing, PricingError> {
    const [first, ...others] = items;
    if (!first) {
      return Result.err({ type: 'NO_ITEMS' });
    }

    const lineAmount = (item: TransactionItem) => item.unitPrice.multiply(item.quantity);
    const basePrice = others.reduce(
      (sum, item) => sum.andThen((subtotal) => lineAmount(item).andThen((line) => subtotal.add(line))),
      lineAmount(first),
    );

    return basePrice.andThen((amount) => Pricing.create(amount, fees.serviceFee, fees.deliveryFee));
  }
}
