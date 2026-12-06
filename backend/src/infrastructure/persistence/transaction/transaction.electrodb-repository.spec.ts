import { FakeDynamoDb } from '../../../../test/utils/fake-dynamodb';
import { unwrap, unwrapError } from '../../../../test/utils/result';
import { buildTransaction } from '../../../../test/utils/transaction';
import { createTransactionEntity } from './transaction.electrodb-entity';
import { TransactionElectroDbRepository } from './transaction.electrodb-repository';

describe('TransactionElectroDbRepository', () => {
  const later = new Date('2026-12-05T10:05:00Z');
  let dynamoDb: FakeDynamoDb;
  let repository: TransactionElectroDbRepository;

  beforeEach(() => {
    dynamoDb = new FakeDynamoDb();
    repository = new TransactionElectroDbRepository(createTransactionEntity(dynamoDb.client, 'transactions'));
  });

  it('creates a pending transaction and reads it back', async () => {
    const transaction = buildTransaction();
    unwrap(await repository.create(transaction));

    expect(unwrap(await repository.findById('transaction-01'))).toEqual(transaction);
  });

  it('keeps the amount, the gateway id and the gateway answer', async () => {
    const gatewayData = {
      status: 'APPROVED',
      payment_method: { extra: { brand: 'VISA', last_four: '4242' } },
    };
    const approved = unwrap(
      unwrap(buildTransaction().withGatewayTransactionId('gw-1', later)).finalize(
        'APPROVED',
        gatewayData,
        later,
      ),
    );
    unwrap(await repository.create(approved));

    const stored = unwrap(await repository.findById('transaction-01'));

    expect(stored).toEqual(approved);
    expect(stored?.properties.gatewayData).toEqual(gatewayData);
  });

  it('never overwrites an existing transaction', async () => {
    unwrap(await repository.create(buildTransaction()));

    expect(dynamoDb.puts[0].ConditionExpression).toContain('attribute_not_exists');
  });

  it('updates a transaction only while it is pending', async () => {
    unwrap(await repository.create(buildTransaction()));
    const withGatewayId = unwrap(buildTransaction().withGatewayTransactionId('gw-1', later));

    unwrap(await repository.update(withGatewayId));

    expect(dynamoDb.puts[1].ConditionExpression).toContain('#status = :status');
    expect(unwrap(await repository.findById('transaction-01'))).toEqual(withGatewayId);
  });

  it('returns null when the transaction does not exist', async () => {
    expect(unwrap(await repository.findById('unknown'))).toBeNull();
  });

  it('reports stored data that breaks the domain rules', async () => {
    unwrap(await repository.create(buildTransaction()));
    for (const item of dynamoDb.items.values()) {
      item.currency = 'XXX';
    }

    expect(unwrapError(await repository.findById('transaction-01')).type).toBe('PERSISTENCE_ERROR');
  });

  it('reports database failures', async () => {
    dynamoDb.fail();

    expect(unwrapError(await repository.create(buildTransaction())).type).toBe('PERSISTENCE_ERROR');
    expect(unwrapError(await repository.findById('transaction-01')).type).toBe('PERSISTENCE_ERROR');
    expect(unwrapError(await repository.update(buildTransaction())).type).toBe('PERSISTENCE_ERROR');
  });
});
