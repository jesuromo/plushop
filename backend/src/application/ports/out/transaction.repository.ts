import { Transaction } from '../../../domain/transaction/transaction';
import { AsyncResult } from '../../../shared/async-result';
import { PersistenceError } from './persistence.error';

export abstract class TransactionRepository {
  abstract create(transaction: Transaction): AsyncResult<Transaction, PersistenceError>;
  abstract findById(transactionId: string): AsyncResult<Transaction | null, PersistenceError>;

  /** Replaces a transaction that is still pending. Fails if it was finalized in the meantime. */
  abstract update(transaction: Transaction): AsyncResult<Transaction, PersistenceError>;
}
