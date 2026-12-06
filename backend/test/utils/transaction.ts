import { Transaction, TransactionInput } from '../../src/domain/transaction/transaction';
import { cop } from './money';
import { unwrap } from './result';

export const buildTransaction = (overrides: Partial<TransactionInput> = {}): Transaction =>
  unwrap(
    Transaction.create({
      id: 'transaction-01',
      orderId: 'order-01',
      amount: cop(9_800_000),
      createdAt: new Date('2026-12-05T10:00:00Z'),
      updatedAt: new Date('2026-12-05T10:00:00Z'),
      ...overrides,
    }),
  );
