import { PersistenceError } from '../../../application/ports/out/persistence.error';
import { TransactionRepository } from '../../../application/ports/out/transaction.repository';
import { Transaction } from '../../../domain/transaction/transaction';
import { AsyncResult } from '../../../shared/async-result';
import { Result } from '../../../shared/result';
import { asPersistenceResult, toPersistenceError } from '../to-persistence-error';
import { TransactionEntity } from './transaction.electrodb-entity';
import { toDomain, toRecord } from './transaction.mapper';

export class TransactionElectroDbRepository implements TransactionRepository {
  constructor(private readonly entity: TransactionEntity) {}

  create(transaction: Transaction): AsyncResult<Transaction, PersistenceError> {
    return AsyncResult.fromPromise(this.entity.create(toRecord(transaction)).go(), toPersistenceError).map(
      () => transaction,
    );
  }

  findById(transactionId: string): AsyncResult<Transaction | null, PersistenceError> {
    return AsyncResult.fromPromise(this.entity.get({ transactionId }).go(), toPersistenceError).andThen(
      ({ data }): Result<Transaction | null, PersistenceError> =>
        data ? asPersistenceResult(toDomain(data)) : Result.ok(null),
    );
  }

  update(transaction: Transaction): AsyncResult<Transaction, PersistenceError> {
    const replace = this.entity
      .put(toRecord(transaction))
      .where(({ status }, { eq }) => eq(status, 'PENDING'))
      .go();

    return AsyncResult.fromPromise(replace, toPersistenceError).map(() => transaction);
  }
}
