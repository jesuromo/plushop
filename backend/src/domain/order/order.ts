import { Result } from '../../shared/result';
import { Fees, Pricing, PricingError } from '../pricing/pricing';
import { OrderError } from './order.errors';
import { OrderItem } from './order-item';

/** Payable, being paid by an attempt (a transaction), or paid. A failed attempt makes it payable again. */
export type OrderStatus = 'PENDING_PAYMENT' | 'PAYMENT_IN_PROGRESS' | 'PAID';

/** PENDING until the order is paid, then ASSIGNED. Later steps (shipped, delivered) fit here. */
export type DeliveryStatus = 'PENDING' | 'ASSIGNED';

export interface Delivery {
  address: string;
  city: string;
  notes?: string;
  status: DeliveryStatus;
}

export interface OrderProperties {
  id: string;
  customerId: string;
  items: readonly OrderItem[];
  /** Charged once per order. The rest of the price is derived from the items. */
  fees: Fees;
  delivery: Delivery;
  status: OrderStatus;
  /** The latest payment attempt, whatever its outcome. */
  lastTransactionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type OrderInput = Omit<OrderProperties, 'status' | 'delivery'> & {
  delivery: Omit<Delivery, 'status'> & { status?: DeliveryStatus };
  status?: OrderStatus;
};

/**
 * What a customer buys, how much it costs and where it goes. It can be paid with several attempts
 * (transactions), but only one at a time and only until one of them is approved.
 */
export class Order {
  private constructor(
    readonly properties: Readonly<OrderProperties>,
    /** Derived from the items and the fees, so it can never disagree with them. */
    readonly pricing: Pricing,
  ) {}

  static create(input: OrderInput): Result<Order, OrderError | PricingError> {
    const reason = validate(input);
    if (reason) {
      return Result.err({ type: 'INVALID_ORDER', reason });
    }

    return Pricing.calculate(input.items, input.fees).map(
      (pricing) =>
        new Order(
          {
            ...input,
            delivery: { ...input.delivery, status: input.delivery.status ?? 'PENDING' },
            status: input.status ?? 'PENDING_PAYMENT',
          },
          pricing,
        ),
    );
  }

  /** Reserves the order for a payment attempt. Rejected if it is paid or another attempt is running. */
  startPayment(transactionId: string, now: Date): Result<Order, OrderError> {
    const { status } = this.properties;
    if (status === 'PAID') {
      return Result.err({ type: 'ORDER_NOT_PAYABLE', status });
    }
    if (status === 'PAYMENT_IN_PROGRESS') {
      return Result.err({ type: 'PAYMENT_IN_PROGRESS' });
    }
    return Result.ok(this.change({ status: 'PAYMENT_IN_PROGRESS', lastTransactionId: transactionId }, now));
  }

  /** The attempt did not succeed: the order can be paid again. */
  releasePayment(transactionId: string, now: Date): Result<Order, OrderError> {
    return this.ifInProgress(transactionId, () => this.change({ status: 'PENDING_PAYMENT' }, now));
  }

  /** The attempt was approved: the order is paid and its delivery is assigned. */
  markPaid(transactionId: string, now: Date): Result<Order, OrderError> {
    return this.ifInProgress(transactionId, () =>
      this.change({ status: 'PAID', delivery: { ...this.properties.delivery, status: 'ASSIGNED' } }, now),
    );
  }

  private ifInProgress(transactionId: string, apply: () => Order): Result<Order, OrderError> {
    const { status, lastTransactionId } = this.properties;
    return status === 'PAYMENT_IN_PROGRESS' && lastTransactionId === transactionId
      ? Result.ok(apply())
      : Result.err({ type: 'UNKNOWN_PAYMENT', transactionId });
  }

  private change(changes: Partial<OrderProperties>, now: Date): Order {
    return new Order({ ...this.properties, ...changes, updatedAt: now }, this.pricing);
  }
}

function validate({ id, customerId, items, delivery }: OrderInput): string | undefined {
  if (!id.trim() || !customerId.trim()) return 'id and customerId are required';
  if (items.length === 0) return 'at least one item is required';
  if (items.some((item) => !item.productId.trim())) return 'every item needs a productId';
  if (items.some((item) => !Number.isSafeInteger(item.quantity) || item.quantity < 1)) {
    return 'every item quantity must be a positive integer';
  }
  if (new Set(items.map((item) => item.productId)).size !== items.length) {
    return 'a product can appear only once';
  }
  if (!delivery.address.trim()) return 'address is required';
  if (!delivery.city.trim()) return 'city is required';
  if (delivery.notes !== undefined && delivery.notes.length > 200)
    return 'notes must have at most 200 characters';
  return undefined;
}
