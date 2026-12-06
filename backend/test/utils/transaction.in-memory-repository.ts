import { PersistenceError } from '../../src/application/ports/out/persistence.error';
import { TransactionRepository } from '../../src/application/ports/out/transaction.repository';
import { Transaction } from '../../src/domain/transaction/transaction';
import { AsyncResult } from '../../src/shared/async-result';
import { Result } from '../../src/shared/result';

export class TransactionInMemoryRepository implements TransactionRepository {
  readonly transactions = new Map<string, Transaction>();

  create(transaction: Transaction): AsyncResult<Transaction, PersistenceError> {
    this.transactions.set(transaction.properties.id, transaction);
    return AsyncResult.from(Result.ok(transaction));
  }

  findById(transactionId: string): AsyncResult<Transaction | null, PersistenceError> {
    return AsyncResult.from(Result.ok(this.transactions.get(transactionId) ?? null));
  }

  update(transaction: Transaction): AsyncResult<Transaction, PersistenceError> {
    this.transactions.set(transaction.properties.id, transaction);
    return AsyncResult.from(Result.ok(transaction));
  }
}
