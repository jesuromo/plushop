import { Product } from '../../../domain/product/product';
import { AsyncResult } from '../../../shared/async-result';
import { PersistenceError } from '../out/persistence.error';

export abstract class ListProductsPort {
  abstract execute(): AsyncResult<Product[], PersistenceError>;
}
