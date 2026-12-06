import { Injectable } from '@nestjs/common';
import { Product } from '../../domain/product/product';
import { AsyncResult } from '../../shared/async-result';
import { ListProductsPort } from '../ports/in/list-products.port';
import { PersistenceError } from '../ports/out/persistence.error';
import { ProductRepository } from '../ports/out/product.repository';

@Injectable()
export class ListProductsUseCase implements ListProductsPort {
  constructor(private readonly productRepository: ProductRepository) {}

  execute(): AsyncResult<Product[], PersistenceError> {
    return this.productRepository.findAll();
  }
}
