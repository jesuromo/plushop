import { Result } from './result';

/**
 * A Result that is not available yet. It allows chaining asynchronous steps,
 * and awaiting it gives back a plain Result.
 */
export class AsyncResult<T, E> implements PromiseLike<Result<T, E>> {
  private constructor(private readonly promise: Promise<Result<T, E>>) {}

  static from<T, E>(result: Result<T, E> | Promise<Result<T, E>>): AsyncResult<T, E> {
    return new AsyncResult(Promise.resolve(result));
  }

  /** Wraps a promise that may reject, turning the rejection into an error. */
  static fromPromise<T, E>(promise: Promise<T>, toError: (cause: unknown) => E): AsyncResult<T, E> {
    return new AsyncResult(
      promise.then(
        (value) => Result.ok<T, E>(value),
        (cause: unknown) => Result.err<E, T>(toError(cause)),
      ),
    );
  }

  /** Runs the results in parallel and combines them. The first failure in the list wins. */
  static all<T, E>(results: readonly AsyncResult<T, E>[]): AsyncResult<T[], E> {
    return new AsyncResult(Promise.all(results).then((all) => Result.all(all)));
  }

  map<U>(fn: (value: T) => U): AsyncResult<U, E> {
    return new AsyncResult(this.promise.then((result) => result.map(fn)));
  }

  /** Recovers from a failure with another step. Skipped on success. */
  orElse<U, F>(fn: (error: E) => Result<U, F> | AsyncResult<U, F>): AsyncResult<T | U, F> {
    return new AsyncResult<T | U, F>(
      this.promise.then((result) =>
        result.match<Promise<Result<T | U, F>>>(
          (value) => Promise.resolve(Result.ok(value)),
          async (error) => await fn(error),
        ),
      ),
    );
  }

  andThen<U, F>(fn: (value: T) => Result<U, F> | AsyncResult<U, F>): AsyncResult<U, E | F> {
    return new AsyncResult<U, E | F>(
      this.promise.then((result) =>
        result.match<Promise<Result<U, E | F>>>(
          async (value) => await fn(value),
          (error) => Promise.resolve(Result.err(error)),
        ),
      ),
    );
  }

  then<A = Result<T, E>, B = never>(
    onFulfilled?: ((result: Result<T, E>) => A | PromiseLike<A>) | null,
    onRejected?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return this.promise.then(onFulfilled, onRejected);
  }
}
