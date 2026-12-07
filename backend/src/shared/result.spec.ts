import { Result } from './result';

describe('Result', () => {
  const double = (n: number) => n * 2;
  const positive = (n: number): Result<number, string> => (n > 0 ? Result.ok(n) : Result.err('not positive'));

  it('maps the value of a success', () => {
    expect(Result.ok(2).map(double)).toEqual(Result.ok(4));
  });

  it('chains steps that can fail', () => {
    expect(Result.ok(1).andThen(positive)).toEqual(Result.ok(1));
    expect(Result.ok(-1).andThen(positive)).toEqual(Result.err('not positive'));
  });

  it('skips the remaining steps after a failure', () => {
    const step = jest.fn(positive);
    const mapper = jest.fn(double);

    const result = Result.err<string, number>('boom').andThen(step).map(mapper);

    expect(result).toEqual(Result.err('boom'));
    expect(step).not.toHaveBeenCalled();
    expect(mapper).not.toHaveBeenCalled();
  });

  it('turns a missing value into the given error', () => {
    expect(Result.fromNullable(1, 'missing')).toEqual(Result.ok(1));
    expect(Result.fromNullable(0, 'missing')).toEqual(Result.ok(0));
    expect(Result.fromNullable(null, 'missing')).toEqual(Result.err('missing'));
    expect(Result.fromNullable(undefined, 'missing')).toEqual(Result.err('missing'));
  });

  it('combines a list of successes into a single success', () => {
    expect(Result.all([Result.ok(1), Result.ok(2)])).toEqual(Result.ok([1, 2]));
    expect(Result.all([])).toEqual(Result.ok([]));
  });

  it('combines a list into the first failure', () => {
    const results = [Result.ok(1), Result.err('first'), Result.err('second')];

    expect(Result.all(results)).toEqual(Result.err('first'));
  });

  it('matches each outcome with its handler', () => {
    const describeResult = (result: Result<number, string>) =>
      result.match(
        (value) => `ok ${value}`,
        (error) => `error ${error}`,
      );

    expect(describeResult(Result.ok(1))).toBe('ok 1');
    expect(describeResult(Result.err('boom'))).toBe('error boom');
  });
});
