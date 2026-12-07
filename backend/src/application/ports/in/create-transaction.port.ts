import { CustomerError } from '../../../domain/customer/customer.errors';
import { OrderError } from '../../../domain/order/order.errors';
import { Transaction } from '../../../domain/transaction/transaction';
import { TransactionError } from '../../../domain/transaction/transaction.errors';
import { AsyncResult } from '../../../shared/async-result';
import { PaymentGatewayError } from '../out/payment-gateway';
import { PersistenceError } from '../out/persistence.error';

export interface CreateTransactionInput {
  orderId: string;
  cardToken: string;
  installments: number;
  acceptanceToken: string;
}

export type CreateTransactionError =
  OrderError | CustomerError | TransactionError | PaymentGatewayError | PersistenceError;

export abstract class CreateTransactionPort {
  abstract execute(input: CreateTransactionInput): AsyncResult<Transaction, CreateTransactionError>;
}
