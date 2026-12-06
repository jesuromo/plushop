import { EntityItem } from 'electrodb';
import { Transaction } from '../../../domain/transaction/transaction';
import { TransactionError } from '../../../domain/transaction/transaction.errors';
import { Money, MoneyError } from '../../../shared/money';
import { Result } from '../../../shared/result';
import { TransactionEntity } from './transaction.electrodb-entity';

export type TransactionRecord = EntityItem<TransactionEntity>;

export function toDomain(record: TransactionRecord): Result<Transaction, TransactionError | MoneyError> {
  return Money.create(record.amountInCents, record.currency).andThen((amount) =>
    Transaction.create({
      id: record.transactionId,
      orderId: record.orderId,
      amount,
      status: record.status,
      gatewayTransactionId: record.gatewayTransactionId,
      gatewayData: record.gatewayData as Record<string, unknown> | undefined,
      createdAt: new Date(record.createdAt),
      updatedAt: new Date(record.updatedAt),
    }),
  );
}

export function toRecord(transaction: Transaction): TransactionRecord {
  const { id, orderId, amount, status, gatewayTransactionId, gatewayData, createdAt, updatedAt } =
    transaction.properties;
  return {
    transactionId: id,
    orderId,
    amountInCents: amount.amountInCents,
    currency: amount.currency,
    status,
    gatewayTransactionId,
    gatewayData,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  };
}
