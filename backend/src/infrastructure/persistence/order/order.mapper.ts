import { EntityItem } from 'electrodb';
import { Order } from '../../../domain/order/order';
import { OrderError } from '../../../domain/order/order.errors';
import { OrderItem } from '../../../domain/order/order-item';
import { PricingError } from '../../../domain/pricing/pricing';
import { Money } from '../../../shared/money';
import { Result } from '../../../shared/result';
import { OrderEntity } from './order.electrodb-entity';

export type OrderRecord = EntityItem<OrderEntity>;

export function toDomain(record: OrderRecord): Result<Order, OrderError | PricingError> {
  const money = (amountInCents: number) => Money.create(amountInCents, record.currency);

  const items = Result.all(
    record.items.map(({ productId, quantity, unitPriceInCents }) =>
      money(unitPriceInCents).map((unitPrice): OrderItem => ({ productId, quantity, unitPrice })),
    ),
  );

  // The base price is not stored: the order derives it from the items.
  const fees = money(record.serviceFeeInCents).andThen((serviceFee) =>
    money(record.deliveryFeeInCents).map((deliveryFee) => ({ serviceFee, deliveryFee })),
  );

  return items.andThen((orderItems) =>
    fees.andThen((orderFees) =>
      Order.create({
        id: record.orderId,
        customerId: record.customerId,
        items: orderItems,
        fees: orderFees,
        delivery: {
          address: record.address,
          city: record.city,
          notes: record.notes,
          status: record.deliveryStatus,
        },
        status: record.status,
        lastTransactionId: record.lastTransactionId,
        createdAt: new Date(record.createdAt),
        updatedAt: new Date(record.updatedAt),
      }),
    ),
  );
}

export function toRecord(order: Order): OrderRecord {
  const { id, customerId, items, fees, delivery, status, lastTransactionId, createdAt, updatedAt } =
    order.properties;
  return {
    orderId: id,
    customerId,
    items: items.map(({ productId, quantity, unitPrice }) => ({
      productId,
      quantity,
      unitPriceInCents: unitPrice.amountInCents,
    })),
    currency: fees.serviceFee.currency,
    serviceFeeInCents: fees.serviceFee.amountInCents,
    deliveryFeeInCents: fees.deliveryFee.amountInCents,
    address: delivery.address,
    city: delivery.city,
    notes: delivery.notes,
    deliveryStatus: delivery.status,
    status,
    lastTransactionId,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  };
}
