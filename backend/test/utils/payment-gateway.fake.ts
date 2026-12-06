import {
  ChargeRequest,
  GatewayPayment,
  PaymentGateway,
  PaymentGatewayError,
} from '../../src/application/ports/out/payment-gateway';
import { AsyncResult } from '../../src/shared/async-result';
import { Result } from '../../src/shared/result';

/** Answers every charge with the configured reply and remembers what it was asked. */
export class FakePaymentGateway implements PaymentGateway {
  readonly charges: ChargeRequest[] = [];
  chargeReply: Result<GatewayPayment, PaymentGatewayError> = Result.ok({
    gatewayTransactionId: 'gw-1',
    status: 'PENDING',
    data: { data: { id: 'gw-1', status: 'PENDING' } },
  });

  charge(request: ChargeRequest): AsyncResult<GatewayPayment, PaymentGatewayError> {
    this.charges.push(request);
    return AsyncResult.from(this.chargeReply);
  }

  findPayment(): AsyncResult<GatewayPayment, PaymentGatewayError> {
    return AsyncResult.from(this.chargeReply);
  }
}
