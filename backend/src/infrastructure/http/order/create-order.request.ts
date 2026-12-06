import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class OrderItemRequest {
  @ApiProperty({ example: 'sleepy-panda' })
  @Matches(/^[a-z0-9-]+$/, { message: 'productId may only contain lowercase letters, numbers and dashes' })
  @MaxLength(64)
  productId: string;

  @ApiProperty({ example: 1, minimum: 1, maximum: 20 })
  @IsInt()
  @Min(1)
  @Max(20)
  quantity: number;
}

export class DeliveryRequest {
  @ApiProperty({ example: 'Calle 1 # 2-3' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  address: string;

  @ApiProperty({ example: 'Bogota' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @ApiPropertyOptional({ example: 'Leave it at the front desk' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  notes?: string;
}

export class CreateOrderRequest {
  @ApiProperty({ description: 'Id returned when the customer was created' })
  @IsUUID()
  customerId: string;

  @ApiProperty({ type: [OrderItemRequest] })
  @ArrayNotEmpty()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => OrderItemRequest)
  items: OrderItemRequest[];

  @ApiProperty({ type: DeliveryRequest })
  @ValidateNested()
  @Type(() => DeliveryRequest)
  delivery: DeliveryRequest;
}
