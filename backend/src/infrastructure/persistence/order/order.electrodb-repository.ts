import { OrderRepository } from '../../../application/ports/out/order.repository';
import { PersistenceError } from '../../../application/ports/out/persistence.error';
import { Order, OrderStatus } from '../../../domain/order/order';
import { OrderError } from '../../../domain/order/order.errors';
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

  update(order: Order, expectedStatus: OrderStatus): AsyncResult<Order, OrderError | PersistenceError> {
    const replace = this.entity
      .put(toRecord(order))
      .where(({ status }, { eq }) => eq(status, expectedStatus))
      .go();

    return AsyncResult.fromPromise(replace, (cause): OrderError | PersistenceError =>
      isConditionFailure(cause) ? { type: 'ORDER_STATE_CHANGED' } : toPersistenceError(cause),
    ).map(() => order);
  }
}

/** DynamoDB refused the write because its condition was false. ElectroDB may wrap the original error. */
function isConditionFailure(error: unknown): boolean {
  for (let current = error; current instanceof Error; current = current.cause) {
    if (current.name === 'ConditionalCheckFailedException') return true;
  }
  return false;
}
