import { FakeDynamoDb } from '../../../../test/utils/fake-dynamodb';
import { cop } from '../../../../test/utils/money';
import { buildOrder } from '../../../../test/utils/order';
import { unwrap, unwrapError } from '../../../../test/utils/result';
import { createOrderEntity } from './order.electrodb-entity';
import { OrderElectroDbRepository } from './order.electrodb-repository';

describe('OrderElectroDbRepository', () => {
  const now = new Date('2026-12-05T10:05:00Z');
  let dynamoDb: FakeDynamoDb;
  let repository: OrderElectroDbRepository;

  beforeEach(() => {
    dynamoDb = new FakeDynamoDb();
    repository = new OrderElectroDbRepository(createOrderEntity(dynamoDb.client, 'orders'));
  });

  it('creates an order and reads it back', async () => {
    const order = buildOrder();
    unwrap(await repository.create(order));

    expect(unwrap(await repository.findById('order-01'))).toEqual(order);
  });

  it('keeps several items, the pricing breakdown and the delivery notes', async () => {
    const items = [
      { productId: 'bear-01', quantity: 2, unitPrice: cop(8_500_000) },
      { productId: 'panda-01', quantity: 1, unitPrice: cop(9_900_000) },
    ];
    const order = buildOrder({
      items,
      delivery: { address: 'Calle 1 # 2-3', city: 'Bogota', notes: 'Leave it at the front desk' },
    });
    unwrap(await repository.create(order));

    const stored = unwrap(await repository.findById('order-01'));

    expect(stored).toEqual(order);
    expect(stored?.pricing.basePrice).toEqual(cop(26_900_000));
  });

  it('does not store the base price, which is the sum of the items', async () => {
    unwrap(await repository.create(buildOrder()));

    const [record] = [...dynamoDb.items.values()];

    expect(record).not.toHaveProperty('basePriceInCents');
    expect(record).toMatchObject({ serviceFeeInCents: 300_000, deliveryFeeInCents: 1_000_000 });
  });

  it.each([
    ['waiting for a payment attempt', (order = buildOrder()) => unwrap(order.startPayment('tx-1', now))],
    ['paid', (order = buildOrder()) => unwrap(unwrap(order.startPayment('tx-1', now)).markPaid('tx-1', now))],
  ])('keeps the payment state of an order %s', async (_state, build) => {
    const order = build();
    unwrap(await repository.create(order));

    expect(unwrap(await repository.findById('order-01'))).toEqual(order);
  });

  it('never overwrites an existing order', async () => {
    unwrap(await repository.create(buildOrder()));

    expect(dynamoDb.puts[0].ConditionExpression).toContain('attribute_not_exists');
  });

  it('returns null when the order does not exist', async () => {
    expect(unwrap(await repository.findById('unknown'))).toBeNull();
  });

  it('reports stored data that breaks the domain rules', async () => {
    unwrap(await repository.create(buildOrder()));
    for (const item of dynamoDb.items.values()) {
      item.currency = 'XXX';
    }

    expect(unwrapError(await repository.findById('order-01')).type).toBe('PERSISTENCE_ERROR');
  });

  it('reports database failures', async () => {
    dynamoDb.fail();

    expect(unwrapError(await repository.create(buildOrder())).type).toBe('PERSISTENCE_ERROR');
    expect(unwrapError(await repository.findById('order-01')).type).toBe('PERSISTENCE_ERROR');
  });
});
