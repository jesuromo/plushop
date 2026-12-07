import { CustomerError } from '../../../domain/customer/customer.errors';
import { OrderError } from '../../../domain/order/order.errors';
import { Transaction } from '../../../domain/transaction/transaction';
import { TransactionError } from '../../../domain/transaction/transaction.errors';
import { AsyncResult } from '../../../shared/async-result';
import { PaymentGatewayError } from '../out/payment-gateway';
import { PersistenceError } from '../out/persistence.error';

export interface CreateTransactionInput {
  orderId: string;
  /** Single-use token of the card, created by the browser. */
  cardToken: string;
  installments: number;
  /** Token of the gateway terms, accepted by the buyer. */
  acceptanceToken: string;
}

export type CreateTransactionError =
  OrderError | CustomerError | TransactionError | PaymentGatewayError | PersistenceError;

/** Starts a payment attempt for an order. */
export abstract class CreateTransactionPort {
  abstract execute(input: CreateTransactionInput): AsyncResult<Transaction, CreateTransactionError>;
}
