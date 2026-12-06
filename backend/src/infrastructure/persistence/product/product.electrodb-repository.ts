import { PersistenceError } from '../../../application/ports/out/persistence.error';
import { ProductRepository } from '../../../application/ports/out/product.repository';
import { Product } from '../../../domain/product/product';
import { AsyncResult } from '../../../shared/async-result';
import { Result } from '../../../shared/result';
import { asPersistenceResult, toPersistenceError } from '../to-persistence-error';
import { ProductEntity } from './product.electrodb-entity';
import { toDomain, toItem } from './product.mapper';

export class ProductElectroDbRepository implements ProductRepository {
  constructor(private readonly entity: ProductEntity) {}

  findAll(): AsyncResult<Product[], PersistenceError> {
    // TODO: add pagination to this query if the number of products grows.
    return AsyncResult.fromPromise(this.entity.scan.go({ pages: 'all' }), toPersistenceError).andThen(
      ({ data }) => Result.all(data.map((item) => asPersistenceResult(toDomain(item)))),
    );
  }

  findById(productId: string): AsyncResult<Product | null, PersistenceError> {
    return AsyncResult.fromPromise(this.entity.get({ productId }).go(), toPersistenceError).andThen(
      ({ data }): Result<Product | null, PersistenceError> =>
        data ? asPersistenceResult(toDomain(data)) : Result.ok(null),
    );
  }

  /** Creates or replaces a product. Only used by the seed: it is not part of the application port. */
  save(product: Product): AsyncResult<Product, PersistenceError> {
    return AsyncResult.fromPromise(this.entity.put(toItem(product)).go(), toPersistenceError).map(
      () => product,
    );
  }
}
