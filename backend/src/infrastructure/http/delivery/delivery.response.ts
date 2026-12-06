import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { DeliveryStatus, Order } from '../../../domain/order/order';

export class DeliveryItemResponse {
  @ApiProperty({ example: 'sleepy-panda' })
  productId: string;

  @ApiProperty({ example: 2 })
  quantity: number;
}

export class DeliveryResponse {
  @ApiProperty({ description: 'Id of the order the delivery belongs to' })
  orderId: string;

  @ApiProperty({ enum: ['PENDING', 'ASSIGNED'], description: 'ASSIGNED once the order is paid' })
  status: DeliveryStatus;

  @ApiProperty({ example: 'Calle 1 # 2-3' })
  address: string;

  @ApiProperty({ example: 'Bogota' })
  city: string;

  @ApiPropertyOptional()
  notes?: string;

  @ApiProperty({ type: [DeliveryItemResponse] })
  items: DeliveryItemResponse[];

  static from(order: Order): DeliveryResponse {
    const { id, delivery, items } = order.properties;
    return {
      orderId: id,
      status: delivery.status,
      address: delivery.address,
      city: delivery.city,
      notes: delivery.notes,
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
    };
  }
}
