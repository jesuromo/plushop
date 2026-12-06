import { Money } from '../../shared/money';
import { Result } from '../../shared/result';
import { TransactionError } from './transaction.errors';

export type TransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR';
export type FinalTransactionStatus = Exclude<TransactionStatus, 'PENDING'>;

/** Last answer of the payment gateway, kept as a document so its shape can evolve freely. */
export type GatewayData = Record<string, unknown>;

export interface TransactionProperties {
  id: string;
  orderId: string;
  /** What was charged in this attempt. */
  amount: Money;
  status: TransactionStatus;
  gatewayTransactionId?: string;
  gatewayData?: GatewayData;
  createdAt: Date;
  updatedAt: Date;
}

export type TransactionInput = Omit<TransactionProperties, 'status'> & { status?: TransactionStatus };

/** One payment attempt of an order. Its id is also the reference sent to the gateway. */
export class Transaction {
  private constructor(readonly properties: Readonly<TransactionProperties>) {}

  static create(input: TransactionInput): Result<Transaction, TransactionError> {
    return !input.id.trim() || !input.orderId.trim()
      ? Result.err({ type: 'INVALID_TRANSACTION', reason: 'id and orderId are required' })
      : Result.ok(new Transaction({ ...input, status: input.status ?? 'PENDING' }));
  }

  /** Records the id the gateway gave to the payment. Only while it is still pending. */
  withGatewayTransactionId(gatewayTransactionId: string, now: Date): Result<Transaction, TransactionError> {
    return this.update({ gatewayTransactionId }, now);
  }

  /** Records the final outcome. A transaction is finalized only once. */
  finalize(
    status: FinalTransactionStatus,
    gatewayData: GatewayData,
    now: Date,
  ): Result<Transaction, TransactionError> {
    return this.update({ status, gatewayData }, now);
  }

  private update(changes: Partial<TransactionProperties>, now: Date): Result<Transaction, TransactionError> {
    const { status } = this.properties;
    return status === 'PENDING'
      ? Result.ok(new Transaction({ ...this.properties, ...changes, updatedAt: now }))
      : Result.err({ type: 'TRANSACTION_ALREADY_FINALIZED', status });
  }
}
