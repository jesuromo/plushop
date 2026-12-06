import { Order } from '../../../domain/order/order';
import { AsyncResult } from '../../../shared/async-result';
import { PersistenceError } from './persistence.error';

export abstract class OrderRepository {
  abstract create(order: Order): AsyncResult<Order, PersistenceError>;
  abstract findById(orderId: string): AsyncResult<Order | null, PersistenceError>;
}
