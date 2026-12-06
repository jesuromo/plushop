import { OrderRepository } from '../../../application/ports/out/order.repository';
import { PersistenceError } from '../../../application/ports/out/persistence.error';
import { Order } from '../../../domain/order/order';
import { AsyncResult } from '../../../shared/async-result';
import { Result } from '../../../shared/result';
import { asPersistenceResult, toPersistenceError } from '../to-persistence-error';
import { OrderEntity } from './order.electrodb-entity';
import { toDomain, toRecord } from './order.mapper';

export class OrderElectroDbRepository implements OrderRepository {
  constructor(private readonly entity: OrderEntity) {}

  create(order: Order): AsyncResult<Order, PersistenceError> {
    return AsyncResult.fromPromise(this.entity.create(toRecord(order)).go(), toPersistenceError).map(
      () => order,
    );
  }

  findById(orderId: string): AsyncResult<Order | null, PersistenceError> {
    return AsyncResult.fromPromise(this.entity.get({ orderId }).go(), toPersistenceError).andThen(
      ({ data }): Result<Order | null, PersistenceError> =>
        data ? asPersistenceResult(toDomain(data)) : Result.ok(null),
    );
  }
}
