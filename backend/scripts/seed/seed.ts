import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { existsSync } from 'node:fs';
import { Product } from '../../src/domain/product/product';
import { createProductEntity } from '../../src/infrastructure/persistence/product/product.electrodb-entity';
import { ProductElectroDbRepository } from '../../src/infrastructure/persistence/product/product.electrodb-repository';
import { Money } from '../../src/shared/money';
import { SEED_PRODUCTS } from './products.seed-data';

/** Validates the dummy data against the domain rules, failing loudly if any of it is wrong. */
function buildProducts(): Product[] {
  return SEED_PRODUCTS.map(({ priceInCents, ...data }) =>
    Money.create(priceInCents, 'COP')
      .andThen((price) => Product.create({ ...data, price }))
      .match(
        (product) => product,
        (error) => {
          throw new Error(`Invalid seed product "${data.id}": ${JSON.stringify(error)}`);
        },
      ),
  );
}

/** Loads the dummy catalog. Running it again restores the original stock. */
async function seed(): Promise<void> {
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }
  const table = process.env.PRODUCTS_TABLE;
  if (!table) {
    throw new Error('PRODUCTS_TABLE is not set');
  }

  const products = buildProducts();
  const client = DynamoDBDocumentClient.from(new DynamoDBClient({}));
  const repository = new ProductElectroDbRepository(createProductEntity(client, table));

  for (const product of products) {
    (await repository.save(product)).match(
      () => console.log(`Saved ${product.properties.id}`),
      (error) => {
        throw new Error(`Could not save ${product.properties.id}`, { cause: error.cause });
      },
    );
  }
}

void seed().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
