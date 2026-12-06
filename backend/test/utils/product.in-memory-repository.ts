import { PersistenceError } from '../../src/application/ports/out/persistence.error';
import { ProductRepository } from '../../src/application/ports/out/product.repository';
import { Product } from '../../src/domain/product/product';
import { AsyncResult } from '../../src/shared/async-result';
import { Result } from '../../src/shared/result';

export class ProductInMemoryRepository implements ProductRepository {
  constructor(private readonly products: Product[] = []) {}

  findAll(): AsyncResult<Product[], PersistenceError> {
    return AsyncResult.from(Result.ok(this.products));
  }

  findById(productId: string): AsyncResult<Product | null, PersistenceError> {
    return AsyncResult.from(
      Result.ok(this.products.find((product) => product.properties.id === productId) ?? null),
    );
  }
}
