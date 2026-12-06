import { Result } from '../../src/shared/result';

/** Returns the value of a success, failing the test otherwise. */
export function unwrap<T, E>(result: Result<T, E>): T {
  return result.match(
    (value) => value,
    (error) => {
      throw new Error(`Expected a success, got ${JSON.stringify(error)}`);
    },
  );
}

/** Returns the error of a failure, failing the test otherwise. */
export function unwrapError<T, E>(result: Result<T, E>): E {
  return result.match(
    (value) => {
      throw new Error(`Expected a failure, got ${JSON.stringify(value)}`);
    },
    (error) => error,
  );
}
