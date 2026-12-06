import { Money } from '../../shared/money';
import { Result } from '../../shared/result';
import { ProductError } from './product.errors';

export interface ProductProperties {
  id: string;
  name: string;
  description: string;
  price: Money;
  stock: number;
  imageUrl: string;
}

export class Product {
  private constructor(private readonly properties: ProductProperties) {}

  static create(properties: ProductProperties): Result<Product, ProductError> {
    if (!properties.id.trim()) {
      return invalid('id is required');
    }
    if (!properties.name.trim()) {
      return invalid('name is required');
    }
    if (!Number.isSafeInteger(properties.stock) || properties.stock < 0) {
      return invalid('stock must be a non-negative integer');
    }
    return Result.ok(new Product({ ...properties }));
  }

  get id(): string {
    return this.properties.id;
  }

  get name(): string {
    return this.properties.name;
  }

  get description(): string {
    return this.properties.description;
  }

  get price(): Money {
    return this.properties.price;
  }

  get stock(): number {
    return this.properties.stock;
  }

  get imageUrl(): string {
    return this.properties.imageUrl;
  }
  
  ensureAvailable(quantity: number): Result<Product, ProductError> {
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      return Result.err({ type: 'INVALID_QUANTITY', quantity });
    }
    if (quantity > this.stock) {
      return Result.err({
        type: 'INSUFFICIENT_STOCK',
        productId: this.id,
        requested: quantity,
        available: this.stock,
      });
    }
    return Result.ok(this);
  }
}

function invalid(reason: string): Result<Product, ProductError> {
  return Result.err({ type: 'INVALID_PRODUCT', reason });
}
