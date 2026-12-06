import { PersistenceError } from '../../src/application/ports/out/persistence.error';
import { OrderRepository } from '../../src/application/ports/out/order.repository';
import { Order, OrderStatus } from '../../src/domain/order/order';
import { OrderError } from '../../src/domain/order/order.errors';
import { AsyncResult } from '../../src/shared/async-result';
import { Result } from '../../src/shared/result';

export class OrderInMemoryRepository implements OrderRepository {
  readonly orders = new Map<string, Order>();

  constructor(orders: Order[] = []) {
    orders.forEach((order) => this.orders.set(order.properties.id, order));
  }

  create(order: Order): AsyncResult<Order, PersistenceError> {
    this.orders.set(order.properties.id, order);
    return AsyncResult.from(Result.ok(order));
  }

  findById(orderId: string): AsyncResult<Order | null, PersistenceError> {
    return AsyncResult.from(Result.ok(this.orders.get(orderId) ?? null));
  }

  update(order: Order, expectedStatus: OrderStatus): AsyncResult<Order, OrderError | PersistenceError> {
    const stored = this.orders.get(order.properties.id);
    if (stored?.properties.status !== expectedStatus) {
      return AsyncResult.from(Result.err({ type: 'ORDER_STATE_CHANGED' }));
    }
    this.orders.set(order.properties.id, order);
    return AsyncResult.from(Result.ok(order));
  }
}
