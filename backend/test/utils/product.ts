import { Product, ProductProperties } from '../../src/domain/product/product';
import { cop } from './money';
import { unwrap } from './result';

/** Builds a valid product, overriding only what a test cares about. */
export function buildProduct(overrides: Partial<ProductProperties> = {}): Product {
  return unwrap(
    Product.create({
      id: 'bear-01',
      name: 'Teddy Bear',
      description: 'A soft brown bear',
      price: cop(8_500_000),
      stock: 3,
      imageUrl: '/images/bear.webp',
      ...overrides,
    }),
  );
}
