import { Product } from '../../../domain/product/product';
import { AsyncResult } from '../../../shared/async-result';
import { PersistenceError } from './persistence.error';

export abstract class ProductRepository {
  abstract findAll(): AsyncResult<Product[], PersistenceError>;
  abstract findById(productId: string): AsyncResult<Product | null, PersistenceError>;
}
