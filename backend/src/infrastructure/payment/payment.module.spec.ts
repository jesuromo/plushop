import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { withoutGatewayEnv } from '../../../test/utils/gateway-env';
import { PaymentGateway } from '../../application/ports/out/payment-gateway';
import { HttpPaymentGateway } from './http-payment-gateway';
import { PaymentModule } from './payment.module';

describe('PaymentModule', () => {
  withoutGatewayEnv();

  const build = (values: Record<string, string>) =>
    Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ ignoreEnvFile: true, isGlobal: true, load: [() => values] }),
        PaymentModule,
      ],
    }).compile();

  it('provides the HTTP gateway when it is configured', async () => {
    const module = await build({
      GATEWAY_BASE_URL: 'https://gateway.test/v1',
      GATEWAY_PUBLIC_KEY: 'pub',
      GATEWAY_PRIVATE_KEY: 'prv',
      GATEWAY_INTEGRITY_SECRET: 'sec',
    });

    expect(module.get(PaymentGateway)).toBeInstanceOf(HttpPaymentGateway);
  });

  it('still starts when it is not configured, so the gateway can report the error', async () => {
    const module = await build({});

    expect(module.get(PaymentGateway)).toBeInstanceOf(HttpPaymentGateway);
  });
});
