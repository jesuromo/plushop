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

  describe('update', () => {
    it('replaces the order, but only while it has the expected status', async () => {
      const order = unwrap(buildOrder().startPayment('tx-1', now));

      unwrap(await repository.update(order, 'PENDING_PAYMENT'));

      const put = dynamoDb.puts.at(-1);
      expect(put?.ConditionExpression).toContain('#status = :status');
      expect(Object.values(put?.ExpressionAttributeValues ?? {})).toContain('PENDING_PAYMENT');
      expect(Object.values(put?.Item ?? {})).toContain('PAYMENT_IN_PROGRESS');
    });

    it('reports that the order changed when the condition is false', async () => {
      dynamoDb.fail(
        Object.assign(new Error('The conditional request failed'), {
          name: 'ConditionalCheckFailedException',
        }),
      );

      expect(unwrapError(await repository.update(buildOrder(), 'PENDING_PAYMENT'))).toEqual({
        type: 'ORDER_STATE_CHANGED',
      });
    });

    it('recognizes the condition failure when it is wrapped', async () => {
      const refused = Object.assign(new Error('refused'), { name: 'ConditionalCheckFailedException' });
      dynamoDb.fail(new Error('ElectroDB failed', { cause: refused }));

      expect(unwrapError(await repository.update(buildOrder(), 'PENDING_PAYMENT'))).toEqual({
        type: 'ORDER_STATE_CHANGED',
      });
    });

    it('reports any other failure as a persistence error', async () => {
      dynamoDb.fail();

      expect(unwrapError(await repository.update(buildOrder(), 'PENDING_PAYMENT')).type).toBe(
        'PERSISTENCE_ERROR',
      );
    });
  });
});
