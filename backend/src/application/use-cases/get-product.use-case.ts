import { Injectable } from '@nestjs/common';
import { Product } from '../../domain/product/product';
import { ProductError } from '../../domain/product/product.errors';
import { AsyncResult } from '../../shared/async-result';
import { Result } from '../../shared/result';
import { GetProductPort } from '../ports/in/get-product.port';
import { PersistenceError } from '../ports/out/persistence.error';
import { ProductRepository } from '../ports/out/product.repository';

@Injectable()
export class GetProductUseCase implements GetProductPort {
  constructor(private readonly productRepository: ProductRepository) {}

  execute(productId: string): AsyncResult<Product, ProductError | PersistenceError> {
    return this.productRepository
      .findById(productId)
      .andThen((product): Result<Product, ProductError> =>
        product ? Result.ok(product) : Result.err({ type: 'PRODUCT_NOT_FOUND', productId }),
      );
  }
}
