import { buildCustomer } from '../../../../test/utils/customer';
import { FakeDynamoDb } from '../../../../test/utils/fake-dynamodb';
import { unwrap, unwrapError } from '../../../../test/utils/result';
import { createCustomerEntity } from './customer.electrodb-entity';
import { CustomerElectroDbRepository } from './customer.electrodb-repository';

describe('CustomerElectroDbRepository', () => {
  let dynamoDb: FakeDynamoDb;
  let repository: CustomerElectroDbRepository;

  beforeEach(() => {
    dynamoDb = new FakeDynamoDb();
    repository = new CustomerElectroDbRepository(createCustomerEntity(dynamoDb.client, 'customers'));
  });

  it('creates a customer and reads it back', async () => {
    const customer = buildCustomer();
    unwrap(await repository.create(customer));

    expect(unwrap(await repository.findById(customer.properties.id))).toEqual(customer);
  });

  it('never overwrites an existing customer', async () => {
    unwrap(await repository.create(buildCustomer()));

    expect(dynamoDb.puts[0].ConditionExpression).toContain('attribute_not_exists');
  });

  it('returns null when the customer does not exist', async () => {
    expect(unwrap(await repository.findById('unknown'))).toBeNull();
  });

  it('reports stored data that breaks the domain rules', async () => {
    unwrap(await repository.create(buildCustomer()));
    for (const item of dynamoDb.items.values()) {
      item.email = 'not-an-email';
    }

    expect(unwrapError(await repository.findById('customer-01')).type).toBe('PERSISTENCE_ERROR');
  });

  it('reports database failures', async () => {
    dynamoDb.fail();

    expect(unwrapError(await repository.create(buildCustomer())).type).toBe('PERSISTENCE_ERROR');
    expect(unwrapError(await repository.findById('customer-01')).type).toBe('PERSISTENCE_ERROR');
  });
});
