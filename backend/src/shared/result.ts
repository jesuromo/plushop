type State<T, E> = { ok: true; value: T } | { ok: false; error: E };

/**
 * Outcome of an operation that can fail (ROP):
 * either a success holding a value, or a failure holding an error.
 */
export class Result<T, E> {
  private constructor(private readonly state: State<T, E>) {}

  static ok<T, E = never>(value: T): Result<T, E> {
    return new Result<T, E>({ ok: true, value });
  }

  static err<E, T = never>(error: E): Result<T, E> {
    return new Result<T, E>({ ok: false, error });
  }

  /** A success with the value, or a failure with the given error when it is missing. */
  static fromNullable<T, const E>(value: T | null | undefined, error: E): Result<T, E> {
    return value === null || value === undefined ? Result.err(error) : Result.ok(value);
  }

  /** Turns a list of results into a result of the list. The first failure wins. */
  static all<T, E>(results: readonly Result<T, E>[]): Result<T[], E> {
    return results.reduce(
      (all, result) => all.andThen((values) => result.map((value) => [...values, value])),
      Result.ok<T[], E>([]),
    );
  }

  map<U>(fn: (value: T) => U): Result<U, E> {
    return this.state.ok ? Result.ok(fn(this.state.value)) : Result.err(this.state.error);
  }

  andThen<U, F>(fn: (value: T) => Result<U, F>): Result<U, E | F> {
    return this.state.ok ? fn(this.state.value) : Result.err(this.state.error);
  }

  /** Leaves the railway: both outcomes must be handled. */
  match<R>(onOk: (value: T) => R, onErr: (error: E) => R): R {
    return this.state.ok ? onOk(this.state.value) : onErr(this.state.error);
  }
}
