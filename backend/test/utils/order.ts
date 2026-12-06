import { Order, OrderInput } from '../../src/domain/order/order';
import { cop } from './money';
import { unwrap } from './result';

export const buildOrder = (overrides: Partial<OrderInput> = {}): Order =>
  unwrap(
    Order.create({
      id: 'order-01',
      customerId: 'customer-01',
      items: [{ productId: 'bear-01', quantity: 1, unitPrice: cop(8_500_000) }],
      fees: { serviceFee: cop(300_000), deliveryFee: cop(1_000_000) },
      delivery: { address: 'Calle 1 # 2-3', city: 'Bogota' },
      createdAt: new Date('2026-12-05T10:00:00Z'),
      updatedAt: new Date('2026-12-05T10:00:00Z'),
      ...overrides,
    }),
  );
