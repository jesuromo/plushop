import { ApiProperty } from '@nestjs/swagger';
import { Product } from '../../../domain/product/product';
import { MoneyResponse } from '../shared/money.response';

export class ProductResponse {
  @ApiProperty({ example: 'sleepy-p4anda' })
  id: string;

  @ApiProperty({ example: 'Sleepy Panda' })
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: MoneyResponse })
  price: MoneyResponse;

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
      price: MoneyResponse.from(price),
      stock,
      imageUrl,
    };
  }
}
