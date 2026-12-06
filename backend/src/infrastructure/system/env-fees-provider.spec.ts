import { ConfigService } from '@nestjs/config';
import { cop } from '../../../test/utils/money';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { EnvFeesProvider } from './env-fees-provider';

describe('EnvFeesProvider', () => {
  const provider = (values: Record<string, string> = {}) => new EnvFeesProvider(new ConfigService(values));

  it('uses the default fees', async () => {
    expect(unwrap(await provider().current())).toEqual({
      serviceFee: cop(300_000),
      deliveryFee: cop(1_000_000),
    });
  });

  it('lets the configuration override each fee', async () => {
    const fees = unwrap(await provider({ SERVICE_FEE: '500000', DELIVERY_FEE: '2000000' }).current());

    expect(fees).toEqual({ serviceFee: cop(500_000), deliveryFee: cop(2_000_000) });
  });

  it('rejects an invalid configured amount', async () => {
    expect(unwrapError(await provider({ SERVICE_FEE: 'abc' }).current()).type).toBe('INVALID_AMOUNT');
    expect(unwrapError(await provider({ DELIVERY_FEE: '-1' }).current()).type).toBe('INVALID_AMOUNT');
  });
});
