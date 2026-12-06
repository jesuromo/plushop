import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { buildProduct } from '../../../../test/utils/product';
import { unwrap, unwrapError } from '../../../../test/utils/result';
import { createProductEntity } from './product.electrodb-entity';
import { ProductElectroDbRepository } from './product.electrodb-repository';

type Item = Record<string, unknown>;

describe('ProductElectroDbRepository', () => {
  let table: Map<string, Item>;
  let client: DynamoDBDocumentClient;
  let repository: ProductElectroDbRepository;

  /** Minimal DynamoDB behind the real client, so ElectroDB runs without AWS. */
  const fakeDynamoDb = (command: unknown): Promise<unknown> => {
    if (command instanceof PutCommand) {
      table.set(command.input.Item?.pk as string, command.input.Item as Item);
      return Promise.resolve({});
    }
    if (command instanceof GetCommand) {
      return Promise.resolve({ Item: table.get(command.input.Key?.pk as string) });
    }
    if (command instanceof ScanCommand) {
      return Promise.resolve({ Items: [...table.values()] });
    }
    return Promise.reject(new Error('Unexpected command'));
  };

  beforeEach(() => {
    table = new Map();
    client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-1' }));
    jest.spyOn(client, 'send').mockImplementation(fakeDynamoDb as never);
    repository = new ProductElectroDbRepository(createProductEntity(client, 'products'));
  });

  it('saves a product and reads it back', async () => {
    const bear = buildProduct();
    unwrap(await repository.save(bear));

    expect(unwrap(await repository.findById(bear.id))).toEqual(bear);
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
    for (const item of table.values()) {
      item.currency = 'XXX';
    }

    expect(unwrapError(await repository.findAll()).type).toBe('PERSISTENCE_ERROR');
    expect(unwrapError(await repository.findById('bear-01')).type).toBe('PERSISTENCE_ERROR');
  });

  it('reports database failures', async () => {
    jest.spyOn(client, 'send').mockImplementation((() => Promise.reject(new Error('down'))) as never);

    expect(unwrapError(await repository.findAll()).type).toBe('PERSISTENCE_ERROR');
    expect(unwrapError(await repository.findById('bear-01')).type).toBe('PERSISTENCE_ERROR');
    expect(unwrapError(await repository.save(buildProduct())).type).toBe('PERSISTENCE_ERROR');
  });
});
