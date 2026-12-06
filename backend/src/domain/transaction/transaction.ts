import { Result } from '../../shared/result';
import { Pricing } from '../pricing/pricing';
import { TransactionError } from './transaction.errors';
import { TransactionItem } from './transaction-item';

export type TransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR';
export type FinalTransactionStatus = Exclude<TransactionStatus, 'PENDING'>;

export type GatewayData = Record<string, unknown>;

export interface TransactionProperties {
  id: string;
  reference: string;
  customerId: string;
  deliveryId: string;
  items: readonly TransactionItem[];
  pricing: Pricing;
  status: TransactionStatus;
  gatewayTransactionId?: string;
  gatewayData?: GatewayData;
  createdAt: Date;
  updatedAt: Date;
}

export type TransactionInput = Omit<TransactionProperties, 'status'> & { status?: TransactionStatus };

export class Transaction {
  private constructor(readonly properties: Readonly<TransactionProperties>) {}

  static create(input: TransactionInput): Result<Transaction, TransactionError> {
    const reason = validate(input);
    return reason
      ? Result.err({ type: 'INVALID_TRANSACTION', reason })
      : Result.ok(new Transaction({ ...input, status: input.status ?? 'PENDING' }));
  }

  get total() {
    return this.properties.pricing.total;
  }

  /** Records the id the gateway gave to the payment. Only while it is still pending. */
  withGatewayTransactionId(gatewayTransactionId: string, now: Date): Result<Transaction, TransactionError> {
    return this.update({ gatewayTransactionId }, now);
  }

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

function validate(input: TransactionInput): string | undefined {
  const { id, reference, customerId, deliveryId, items } = input;
  if (![id, reference, customerId, deliveryId].every((value) => value.trim())) {
    return 'id, reference, customerId and deliveryId are required';
  }
  if (items.length === 0) return 'at least one item is required';
  if (items.some((item) => !item.productId.trim())) return 'every item needs a productId';
  if (items.some((item) => !Number.isSafeInteger(item.quantity) || item.quantity < 1)) {
    return 'every item quantity must be a positive integer';
  }
  if (new Set(items.map((item) => item.productId)).size !== items.length) {
    return 'a product can appear only once';
  }
  return undefined;
}
