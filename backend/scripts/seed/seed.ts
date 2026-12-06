import { Logger, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Product } from '../../src/domain/product/product';
import { PersistenceModule } from '../../src/infrastructure/persistence/persistence.module';
import { ProductElectroDbRepository } from '../../src/infrastructure/persistence/product/product.electrodb-repository';
import { Money } from '../../src/shared/money';
import { SEED_PRODUCTS } from './products.seed-data';

@Module({ imports: [ConfigModule.forRoot({ isGlobal: true }), PersistenceModule] })
class SeedModule {}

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
  const logger = new Logger('Seed');
  const products = buildProducts();
  const app = await NestFactory.createApplicationContext(SeedModule);
  const repository = app.get(ProductElectroDbRepository);

  for (const product of products) {
    (await repository.save(product)).match(
      () => logger.log(`Saved ${product.properties.id}`),
      (error) => {
        throw new Error(`Could not save ${product.properties.id}`, { cause: error.cause });
      },
    );
  }

  await app.close();
}

void seed().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
