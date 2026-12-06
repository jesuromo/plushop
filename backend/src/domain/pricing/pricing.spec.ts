import { cop } from '../../../test/utils/money';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { Money } from '../../shared/money';
import { Pricing } from './pricing';

describe('Pricing', () => {
  const fees = { serviceFee: cop(300_000), deliveryFee: cop(1_000_000) };
  const item = (quantity: number, unitPrice = cop(8_500_000)) => ({
    productId: 'bear-01',
    quantity,
    unitPrice,
  });

  it('derives the total from its three amounts', () => {
    const pricing = unwrap(Pricing.create(cop(8_500_000), fees.serviceFee, fees.deliveryFee));

    expect(pricing.total).toEqual(cop(9_800_000));
  });

  it('charges the unit price once per unit, plus the fees once', () => {
    const pricing = unwrap(Pricing.calculate([item(3)], fees));

    expect(pricing.basePrice).toEqual(cop(25_500_000));
    expect(pricing.serviceFee).toEqual(fees.serviceFee);
    expect(pricing.deliveryFee).toEqual(fees.deliveryFee);
    expect(pricing.total).toEqual(cop(26_800_000));
  });

  it('adds up several products and still charges the fees once', () => {
    const pricing = unwrap(Pricing.calculate([item(2), item(1, cop(9_900_000))], fees));

    expect(pricing.basePrice).toEqual(cop(26_900_000));
    expect(pricing.total).toEqual(cop(28_200_000));
  });

  it('rejects a purchase without items', () => {
    expect(unwrapError(Pricing.calculate([], fees))).toEqual({ type: 'NO_ITEMS' });
  });

  it('rejects amounts in different currencies', () => {
    // Only COP exists today, so a Money in another currency has to be forced.
    const dollars = Object.assign(Object.create(Money.prototype) as Money, {
      amountInCents: 100,
      currency: 'USD',
    });

    expect(unwrapError(Pricing.create(cop(100), dollars, cop(100))).type).toBe('CURRENCY_MISMATCH');
  });

  it('rejects an invalid quantity', () => {
    expect(unwrapError(Pricing.calculate([item(-1)], fees)).type).toBe('INVALID_AMOUNT');
    expect(unwrapError(Pricing.calculate([item(1), item(-1)], fees)).type).toBe('INVALID_AMOUNT');
  });
});
