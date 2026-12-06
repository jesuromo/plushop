import { AsyncResult } from './async-result';
import { Result } from './result';

describe('AsyncResult', () => {
  const start = (n: number) => AsyncResult.from(Result.ok<number, string>(n));

  it('chains synchronous and asynchronous steps', async () => {
    const result = await start(1)
      .map((n) => n + 1)
      .andThen((n) => Result.ok(n * 10))
      .andThen((n) => AsyncResult.from(Promise.resolve(Result.ok(n + 1))));

    expect(result).toEqual(Result.ok(21));
  });

  it('skips the remaining steps after a failure', async () => {
    const step = jest.fn((n: number) => Result.ok(n));

    const result = await start(1)
      .andThen(() => Result.err('boom'))
      .andThen(step);

    expect(result).toEqual(Result.err('boom'));
    expect(step).not.toHaveBeenCalled();
  });

  it('turns a resolved promise into a success', async () => {
    const result = await AsyncResult.fromPromise(Promise.resolve(5), () => 'failed');

    expect(result).toEqual(Result.ok(5));
  });

  it('turns a rejected promise into an error', async () => {
    const result = await AsyncResult.fromPromise(
      Promise.reject(new Error('network down')),
      (cause) => (cause as Error).message,
    );

    expect(result).toEqual(Result.err('network down'));
  });
});
