import { PersistenceError } from '../../application/ports/out/persistence.error';

export function toPersistenceError(cause: unknown): PersistenceError {
  return { type: 'PERSISTENCE_ERROR', cause };
}
