import { GatewayData, TransactionStatus } from '../../../domain/transaction/transaction';
import { AsyncResult } from '../../../shared/async-result';
import { Money } from '../../../shared/money';

export interface ChargeRequest {
  /** Unique for each attempt: the gateway rejects a repeated reference. */
  reference: string;
  amount: Money;
  customerEmail: string;
  /** Single-use token of the card, created by the browser. The card itself never reaches us. */
  cardToken: string;
  installments: number;
  /** Single-use token of the gateway terms, accepted by the buyer in the browser. */
  acceptanceToken: string;
}

/** What the gateway says about a payment at a given moment. */
export interface GatewayPayment {
  gatewayTransactionId: string;
  status: TransactionStatus;
  /** The answer of the gateway as it came, kept for reference. */
  data: GatewayData;
}

export type PaymentGatewayError =
  /** The gateway refused the request (for example an invalid card token). */
  | { type: 'GATEWAY_REJECTED'; reason: string }
  /** No usable answer: network failure, timeout, server error or an unexpected response. */
  | { type: 'GATEWAY_UNAVAILABLE'; reason: string };

export abstract class PaymentGateway {
  abstract charge(request: ChargeRequest): AsyncResult<GatewayPayment, PaymentGatewayError>;
  abstract findPayment(gatewayTransactionId: string): AsyncResult<GatewayPayment, PaymentGatewayError>;
}
