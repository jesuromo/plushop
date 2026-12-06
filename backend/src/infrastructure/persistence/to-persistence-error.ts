import { PersistenceError } from '../../application/ports/out/persistence.error';
import { Result } from '../../shared/result';

export function toPersistenceError(cause: unknown): PersistenceError {
  return { type: 'PERSISTENCE_ERROR', cause };
}

/** Stored data that breaks the domain rules is reported as a persistence error. */
export function asPersistenceResult<T, E>(result: Result<T, E>): Result<T, PersistenceError> {
  return result.match(
    (value) => Result.ok(value),
    (error) => Result.err(toPersistenceError(error)),
  );
}
