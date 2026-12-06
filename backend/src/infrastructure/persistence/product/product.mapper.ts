import { EntityItem } from 'electrodb';
import { Product } from '../../../domain/product/product';
import { ProductError } from '../../../domain/product/product.errors';
import { Money, MoneyError } from '../../../shared/money';
import { Result } from '../../../shared/result';
import { ProductEntity } from './product.electrodb-entity';

export type ProductItem = EntityItem<ProductEntity>;

export function toDomain(item: ProductItem): Result<Product, ProductError | MoneyError> {
  return Money.create(item.priceInCents, item.currency).andThen((price) =>
    Product.create({
      id: item.productId,
      name: item.name,
      description: item.description,
      price,
      stock: item.stock,
      imageUrl: item.imageUrl,
    }),
  );
}

export function toItem(product: Product): ProductItem {
  return {
    productId: product.id,
    name: product.name,
    description: product.description,
    priceInCents: product.price.amountInCents,
    currency: product.price.currency,
    stock: product.stock,
    imageUrl: product.imageUrl,
  };
}
