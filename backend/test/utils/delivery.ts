import { Delivery, DeliveryInput } from '../../src/domain/delivery/delivery';
import { unwrap } from './result';

export const buildDelivery = (overrides: Partial<DeliveryInput> = {}): Delivery =>
  unwrap(
    Delivery.create({
      id: 'delivery-01',
      transactionId: 'transaction-01',
      address: 'Calle 1 # 2-3',
      city: 'Bogota',
      ...overrides,
    }),
  );
