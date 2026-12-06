import { OrderError } from '../../../domain/order/order.errors';
import { Transaction } from '../../../domain/transaction/transaction';
import { TransactionError } from '../../../domain/transaction/transaction.errors';
import { AsyncResult } from '../../../shared/async-result';
import { PaymentGatewayError } from '../out/payment-gateway';
import { PersistenceError } from '../out/persistence.error';

export type GetTransactionError = TransactionError | OrderError | PaymentGatewayError | PersistenceError;

/** The current state of a payment attempt. While it is pending, the gateway is asked for its outcome. */
export abstract class GetTransactionPort {
  abstract execute(transactionId: string): AsyncResult<Transaction, GetTransactionError>;
}
