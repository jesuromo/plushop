import {
  ChargeRequest,
  GatewayPayment,
  PaymentGateway,
  PaymentGatewayError,
} from '../../src/application/ports/out/payment-gateway';
import { AsyncResult } from '../../src/shared/async-result';
import { Result } from '../../src/shared/result';

type Reply<T> = Result<T, PaymentGatewayError>;

export const gatewayAnswer = (status: GatewayPayment['status']): Reply<GatewayPayment> =>
  Result.ok({ gatewayTransactionId: 'gw-1', status, data: { data: { id: 'gw-1', status } } });

/** Answers each call with its configured reply and remembers the charges it was asked for. */
export class FakePaymentGateway implements PaymentGateway {
  readonly charges: ChargeRequest[] = [];
  chargeReply: Reply<GatewayPayment> = gatewayAnswer('PENDING');
  paymentReply: Reply<GatewayPayment> = gatewayAnswer('PENDING');

  charge(request: ChargeRequest): AsyncResult<GatewayPayment, PaymentGatewayError> {
    this.charges.push(request);
    return AsyncResult.from(this.chargeReply);
  }

  findPayment(): AsyncResult<GatewayPayment, PaymentGatewayError> {
    return AsyncResult.from(this.paymentReply);
  }
}
