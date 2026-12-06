import { Clock } from '../../src/application/ports/out/clock';
import { FeesProvider } from '../../src/application/ports/out/fees-provider';
import { IdGenerator } from '../../src/application/ports/out/id-generator';
import { Fees } from '../../src/domain/pricing/pricing';
import { AsyncResult } from '../../src/shared/async-result';
import { Result } from '../../src/shared/result';
import { cop } from './money';

/** Ids "id-1", "id-2"... so tests know them in advance. */
export class SequentialIdGenerator implements IdGenerator {
  private last = 0;

  next(): string {
    return `id-${++this.last}`;
  }
}

export class FixedClock implements Clock {
  constructor(private readonly date = new Date('2026-12-05T10:00:00Z')) {}

  now(): Date {
    return this.date;
  }
}

export class FixedFeesProvider implements FeesProvider {
  current() {
    const fees: Fees = { serviceFee: cop(300_000), deliveryFee: cop(1_000_000) };
    return AsyncResult.from(Result.ok(fees));
  }
}
