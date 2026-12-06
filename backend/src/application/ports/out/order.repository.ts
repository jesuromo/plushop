import { Order, OrderStatus } from '../../../domain/order/order';
import { OrderError } from '../../../domain/order/order.errors';
import { AsyncResult } from '../../../shared/async-result';
import { PersistenceError } from './persistence.error';

export abstract class OrderRepository {
  abstract create(order: Order): AsyncResult<Order, PersistenceError>;
  abstract findById(orderId: string): AsyncResult<Order | null, PersistenceError>;

  /**
   * Replaces the order only if it is still in the status it was read with, Otherwise it fails with ORDER_STATE_CHANGED.
   */
  abstract update(
    order: Order,
    expectedStatus: OrderStatus,
  ): AsyncResult<Order, OrderError | PersistenceError>;
}
