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
    const { id, name, description, price, stock, imageUrl } = product.properties;
    return {
      id,
      name,
      description,
      price: { amountInCents: price.amountInCents, currency: price.currency },
      stock,
      imageUrl,
    };
  }
}
