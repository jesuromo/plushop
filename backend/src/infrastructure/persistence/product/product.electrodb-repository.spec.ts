import { FakeDynamoDb } from '../../../../test/utils/fake-dynamodb';
import { buildProduct } from '../../../../test/utils/product';
import { unwrap, unwrapError } from '../../../../test/utils/result';
import { createProductEntity } from './product.electrodb-entity';
import { ProductElectroDbRepository } from './product.electrodb-repository';

describe('ProductElectroDbRepository', () => {
  let dynamoDb: FakeDynamoDb;
  let repository: ProductElectroDbRepository;

  beforeEach(() => {
    dynamoDb = new FakeDynamoDb();
    repository = new ProductElectroDbRepository(createProductEntity(dynamoDb.client, 'products'));
  });

  it('saves a product and reads it back', async () => {
    const bear = buildProduct();
    unwrap(await repository.save(bear));

    expect(unwrap(await repository.findById(bear.properties.id))).toEqual(bear);
  });

  it('returns null when the product does not exist', async () => {
    expect(unwrap(await repository.findById('unknown'))).toBeNull();
  });

  it('lists every product', async () => {
    const products = [buildProduct(), buildProduct({ id: 'panda-01', name: 'Panda' })];
    for (const product of products) {
      unwrap(await repository.save(product));
    }

    expect(unwrap(await repository.findAll())).toEqual(products);
  });

  it('reports stored data that breaks the domain rules', async () => {
    unwrap(await repository.save(buildProduct()));
    for (const item of dynamoDb.items.values()) {
      item.currency = 'XXX';
    }

    expect(unwrapError(await repository.findAll()).type).toBe('PERSISTENCE_ERROR');
    expect(unwrapError(await repository.findById('bear-01')).type).toBe('PERSISTENCE_ERROR');
  });

  it('reports database failures', async () => {
    dynamoDb.fail();

    expect(unwrapError(await repository.findAll()).type).toBe('PERSISTENCE_ERROR');
    expect(unwrapError(await repository.findById('bear-01')).type).toBe('PERSISTENCE_ERROR');
    expect(unwrapError(await repository.save(buildProduct())).type).toBe('PERSISTENCE_ERROR');
  });
});
