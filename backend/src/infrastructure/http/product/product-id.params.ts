import { ApiProperty } from '@nestjs/swagger';
import { Matches, MaxLength } from 'class-validator';

export class ProductIdParams {
  @ApiProperty({ example: 'sleepy-p4nda' })
  @Matches(/^[a-z0-9-]+$/, { message: 'productId may only contain lowercase letters, numbers and dashes' })
  @MaxLength(64)
  productId: string;
}
