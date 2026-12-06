import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { PaymentGateway } from '../../application/ports/out/payment-gateway';
import { loadGatewayConfig } from './gateway-config';
import { HttpPaymentGateway } from './http-payment-gateway';
import { readSsmParameter } from './read-ssm-parameter';

const GATEWAY_TIMEOUT_MS = 10_000;

@Module({
  providers: [
    {
      provide: PaymentGateway,
      inject: [ConfigService],
      // Nest waits for it, so a missing configuration stops the start-up.
      useFactory: async (config: ConfigService) => {
        const { baseUrl, ...credentials } = await loadGatewayConfig(config, readSsmParameter);
        return new HttpPaymentGateway(
          axios.create({ baseURL: baseUrl, timeout: GATEWAY_TIMEOUT_MS }),
          credentials,
        );
      },
    },
  ],
  exports: [PaymentGateway],
})
export class PaymentModule {}
