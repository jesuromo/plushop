import { SystemClock } from './system-clock';
import { UuidIdGenerator } from './uuid-id-generator';

describe('System adapters', () => {
  it('generates unique UUIDs', () => {
    const generator = new UuidIdGenerator();
    const [first, second] = [generator.next(), generator.next()];

    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(second).not.toBe(first);
  });

  it('tells the current time', () => {
    const before = Date.now();
    const now = new SystemClock().now().getTime();

    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(Date.now());
  });
});
