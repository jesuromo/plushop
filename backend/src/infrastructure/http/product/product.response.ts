import { ApiProperty } from '@nestjs/swagger';
import { Product } from '../../../domain/product/product';

export class PriceResponse {
  @ApiProperty({ example: 8500000, description: 'Amount in minor units (cents)' })
  amountInCents: number;

  @ApiProperty({ example: 'COP', description: 'ISO 4217 code' })
  currency: string;
}

export class ProductResponse {
  @ApiProperty({ example: 'sleepy-p4anda' })
  id: string;

  @ApiProperty({ example: 'Sleepy Panda' })
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: PriceResponse })
  price: PriceResponse;

  @ApiProperty({ example: 12 })
  stock: number;

  @ApiProperty({ example: '/images/sleepy-panda.png' })
  imageUrl: string;

  static from(product: Product): ProductResponse {
    return {
      id: product.id,
      name: product.name,
      description: product.description,
      price: { amountInCents: product.price.amountInCents, currency: product.price.currency },
      stock: product.stock,
      imageUrl: product.imageUrl,
    };
  }
}
