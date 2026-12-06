import { FakeDynamoDb } from '../../../../test/utils/fake-dynamodb';
import { buildOrder } from '../../../../test/utils/order';
import { unwrap, unwrapError } from '../../../../test/utils/result';
import { buildTransaction } from '../../../../test/utils/transaction';
import { cop } from '../../../../test/utils/money';
import { createOrderEntity } from '../order/order.electrodb-entity';
import { createProductEntity } from '../product/product.electrodb-entity';
import { createTransactionEntity } from '../transaction/transaction.electrodb-entity';
import { OrderPaymentsElectroDbRepository } from './order-payments.electrodb-repository';

describe('OrderPaymentsElectroDbRepository', () => {
  const now = new Date('2026-12-05T10:05:00Z');
  const items = [
    { productId: 'bear-01', quantity: 2, unitPrice: cop(8_500_000) },
    { productId: 'panda-01', quantity: 1, unitPrice: cop(9_900_000) },
  ];
  let dynamoDb: FakeDynamoDb;
  let repository: OrderPaymentsElectroDbRepository;

  beforeEach(() => {
    dynamoDb = new FakeDynamoDb();
    repository = new OrderPaymentsElectroDbRepository(dynamoDb.client, {
      orders: createOrderEntity(dynamoDb.client, 'orders'),
      transactions: createTransactionEntity(dynamoDb.client, 'transactions'),
      products: createProductEntity(dynamoDb.client, 'products'),
    });
  });

  const inProgress = () => unwrap(buildOrder({ items }).startPayment('transaction-01', now));
  const cancelled = (...codes: string[]) =>
    Object.assign(new Error('Transaction cancelled'), {
      name: 'TransactionCanceledException',
      CancellationReasons: codes.map((Code) => ({ Code })),
    });

  describe('reserve', () => {
    it('saves the order, creates the transaction and takes the stock in one transaction', async () => {
      unwrap(await repository.reserve(inProgress(), buildTransaction()));

      const [writes] = dynamoDb.transactionWrites;
      expect(writes).toHaveLength(4);
      expect(writes[0].Put?.TableName).toBe('orders');
      expect(writes[0].Put?.ConditionExpression).toContain('#status = :status');
      expect(Object.values(writes[0].Put?.ExpressionAttributeValues ?? {})).toContain('PENDING_PAYMENT');
      expect(writes[1].Put?.TableName).toBe('transactions');
      expect(writes[1].Put?.ConditionExpression).toContain('attribute_not_exists');
      expect(writes.slice(2).map((write) => write.Update?.TableName)).toEqual(['products', 'products']);
      expect(writes[2].Update?.ConditionExpression).toContain('>=');
      expect(Object.values(writes[2].Update?.ExpressionAttributeValues ?? {})).toContain(2);
    });

    it('reports that the order changed when its own condition fails', async () => {
      dynamoDb.fail(cancelled('ConditionalCheckFailed', 'None', 'None', 'None'));

      expect(unwrapError(await repository.reserve(inProgress(), buildTransaction()))).toEqual({
        type: 'ORDER_STATE_CHANGED',
      });
    });

    it('names the product that ran out', async () => {
      dynamoDb.fail(cancelled('None', 'None', 'None', 'ConditionalCheckFailed'));

      expect(unwrapError(await repository.reserve(inProgress(), buildTransaction()))).toEqual({
        type: 'STOCK_UNAVAILABLE',
        productId: 'panda-01',
      });
    });

    it('reports any other failure as a persistence error', async () => {
      dynamoDb.fail(cancelled('None', 'ConditionalCheckFailed', 'None', 'None'));
      expect(unwrapError(await repository.reserve(inProgress(), buildTransaction())).type).toBe(
        'PERSISTENCE_ERROR',
      );

      dynamoDb.fail();
      expect(unwrapError(await repository.reserve(inProgress(), buildTransaction())).type).toBe(
        'PERSISTENCE_ERROR',
      );
    });
  });

  describe('settle', () => {
    const declined = () => unwrap(buildTransaction().finalize('DECLINED', { status: 'DECLINED' }, now));

    it('saves a paid order and its transaction without touching the stock', async () => {
      const paid = unwrap(inProgress().markPaid('transaction-01', now));
      const approved = unwrap(buildTransaction().finalize('APPROVED', {}, now));

      unwrap(await repository.settle(paid, approved));

      const [writes] = dynamoDb.transactionWrites;
      expect(writes.map((write) => write.Put?.TableName)).toEqual(['orders', 'transactions']);
      expect(writes[0].Put?.ConditionExpression).toContain('AND');
      expect(Object.values(writes[0].Put?.ExpressionAttributeValues ?? {})).toEqual(
        expect.arrayContaining(['PAYMENT_IN_PROGRESS', 'transaction-01']),
      );
      expect(Object.values(writes[1].Put?.ExpressionAttributeValues ?? {})).toContain('PENDING');
    });

    it('gives the stock back when the order is payable again', async () => {
      const released = unwrap(inProgress().releasePayment('transaction-01', now));

      unwrap(await repository.settle(released, declined()));

      const [writes] = dynamoDb.transactionWrites;
      expect(writes.map((write) => write.Put?.TableName ?? write.Update?.TableName)).toEqual([
        'orders',
        'transactions',
        'products',
        'products',
      ]);
      expect(writes[2].Update?.UpdateExpression).toContain('ADD');
    });

    it('reports that the attempt was already closed', async () => {
      const released = unwrap(inProgress().releasePayment('transaction-01', now));
      dynamoDb.fail(cancelled('None', 'ConditionalCheckFailed'));

      expect(unwrapError(await repository.settle(released, declined()))).toEqual({
        type: 'ORDER_STATE_CHANGED',
      });
    });

    it('reports other failures as persistence errors', async () => {
      const released = unwrap(inProgress().releasePayment('transaction-01', now));
      dynamoDb.fail();

      expect(unwrapError(await repository.settle(released, declined())).type).toBe('PERSISTENCE_ERROR');
    });
  });
});
