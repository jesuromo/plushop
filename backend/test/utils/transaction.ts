import { Transaction, TransactionInput } from '../../src/domain/transaction/transaction';
import { cop } from './money';
import { buildPricing } from './pricing';
import { unwrap } from './result';

export const buildTransaction = (overrides: Partial<TransactionInput> = {}): Transaction =>
  unwrap(
    Transaction.create({
      id: 'transaction-01',
      reference: 'plushop-0001',
      customerId: 'customer-01',
      deliveryId: 'delivery-01',
      items: [{ productId: 'bear-01', quantity: 1, unitPrice: cop(8_500_000) }],
      pricing: buildPricing(),
      createdAt: new Date('2026-12-05T10:00:00Z'),
      updatedAt: new Date('2026-12-05T10:00:00Z'),
      ...overrides,
    }),
  );
