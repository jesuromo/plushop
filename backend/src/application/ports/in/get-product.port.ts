import { Product } from '../../../domain/product/product';
import { ProductError } from '../../../domain/product/product.errors';
import { AsyncResult } from '../../../shared/async-result';
import { PersistenceError } from '../out/persistence.error';

export abstract class GetProductPort {
  abstract execute(productId: string): AsyncResult<Product, ProductError | PersistenceError>;
}
