import { Pricing } from '../../src/domain/pricing/pricing';
import { cop } from './money';
import { unwrap } from './result';

export const buildPricing = (): Pricing =>
  unwrap(Pricing.create(cop(8_500_000), cop(300_000), cop(1_000_000)));
