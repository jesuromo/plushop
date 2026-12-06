import { PersistenceError } from '../../../application/ports/out/persistence.error';
import { ProductRepository } from '../../../application/ports/out/product.repository';
import { Product } from '../../../domain/product/product';
import { AsyncResult } from '../../../shared/async-result';
import { Result } from '../../../shared/result';
import { toPersistenceError } from '../to-persistence-error';
import { ProductEntity } from './product.electrodb-entity';
import { ProductItem, toDomain, toItem } from './product.mapper';

export class ProductElectroDbRepository implements ProductRepository {
  constructor(private readonly entity: ProductEntity) {}

  findAll(): AsyncResult<Product[], PersistenceError> {
    // TODO: add pagination to this query if the number of products grows.
    return AsyncResult.fromPromise(this.entity.scan.go({ pages: 'all' }), toPersistenceError).andThen(
      ({ data }) => toProducts(data),
    );
  }

  findById(productId: string): AsyncResult<Product | null, PersistenceError> {
    return AsyncResult.fromPromise(this.entity.get({ productId }).go(), toPersistenceError).andThen(
      ({ data }): Result<Product | null, PersistenceError> => (data ? toProduct(data) : Result.ok(null)),
    );
  }

  /** Creates or replaces a product. Only used by the seed: it is not part of the application port. */
  save(product: Product): AsyncResult<Product, PersistenceError> {
    return AsyncResult.fromPromise(this.entity.put(toItem(product)).go(), toPersistenceError).map(
      () => product,
    );
  }
}

/** Stored data that breaks the domain rules is reported as a persistence error. */
function toProduct(item: ProductItem): Result<Product, PersistenceError> {
  return toDomain(item).match(
    (product) => Result.ok(product),
    (error) => Result.err(toPersistenceError(error)),
  );
}

function toProducts(items: ProductItem[]): Result<Product[], PersistenceError> {
  return items.reduce(
    (result, item) => result.andThen((products) => toProduct(item).map((product) => [...products, product])),
    Result.ok<Product[], PersistenceError>([]),
  );
}
