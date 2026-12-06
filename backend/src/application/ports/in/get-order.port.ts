import { Order } from '../../../domain/order/order';
import { OrderError } from '../../../domain/order/order.errors';
import { AsyncResult } from '../../../shared/async-result';
import { PersistenceError } from '../out/persistence.error';

export abstract class GetOrderPort {
  abstract execute(orderId: string): AsyncResult<Order, OrderError | PersistenceError>;
}
