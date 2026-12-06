import { Injectable } from '@nestjs/common';
import { Order } from '../../domain/order/order';
import { OrderError } from '../../domain/order/order.errors';
import { AsyncResult } from '../../shared/async-result';
import { Result } from '../../shared/result';
import { GetOrderPort } from '../ports/in/get-order.port';
import { OrderRepository } from '../ports/out/order.repository';
import { PersistenceError } from '../ports/out/persistence.error';

@Injectable()
export class GetOrderUseCase implements GetOrderPort {
  constructor(private readonly orderRepository: OrderRepository) {}

  execute(orderId: string): AsyncResult<Order, OrderError | PersistenceError> {
    return this.orderRepository
      .findById(orderId)
      .andThen((order): Result<Order, OrderError> =>
        order ? Result.ok(order) : Result.err({ type: 'ORDER_NOT_FOUND', orderId }),
      );
  }
}
