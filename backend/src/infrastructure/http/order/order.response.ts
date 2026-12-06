import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { DeliveryStatus, Order, OrderStatus } from '../../../domain/order/order';
import { MoneyResponse } from '../shared/money.response';

export class OrderItemResponse {
  @ApiProperty({ example: 'sleepy-panda' })
  productId: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ type: MoneyResponse, description: 'Price of one unit when the order was made' })
  unitPrice: MoneyResponse;
}

export class PricingResponse {
  @ApiProperty({ type: MoneyResponse, description: 'Sum of every item: quantity times unit price' })
  basePrice: MoneyResponse;

  @ApiProperty({ type: MoneyResponse, description: 'Charged on every order' })
  serviceFee: MoneyResponse;

  @ApiProperty({ type: MoneyResponse })
  deliveryFee: MoneyResponse;

  @ApiProperty({ type: MoneyResponse })
  total: MoneyResponse;
}

export class OrderDeliveryResponse {
  @ApiProperty({ example: 'Calle 1 # 2-3' })
  address: string;

  @ApiProperty({ example: 'Bogota' })
  city: string;

  @ApiPropertyOptional()
  notes?: string;

  @ApiProperty({ enum: ['PENDING', 'ASSIGNED'] })
  status: DeliveryStatus;
}

export class OrderResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  customerId: string;

  @ApiProperty({ enum: ['PENDING_PAYMENT', 'PAYMENT_IN_PROGRESS', 'PAID'] })
  status: OrderStatus;

  @ApiProperty({ type: [OrderItemResponse] })
  items: OrderItemResponse[];

  @ApiProperty({ type: PricingResponse })
  pricing: PricingResponse;

  @ApiProperty({ type: OrderDeliveryResponse })
  delivery: OrderDeliveryResponse;

  @ApiPropertyOptional({ description: 'The latest payment attempt, whatever its outcome' })
  lastTransactionId?: string;

  @ApiProperty({ example: '2026-12-05T10:00:00.000Z' })
  createdAt: string;

  static from(order: Order): OrderResponse {
    const { id, customerId, status, items, delivery, lastTransactionId, createdAt } = order.properties;
    const { basePrice, serviceFee, deliveryFee, total } = order.pricing;
    return {
      id,
      customerId,
      status,
      items: items.map(({ productId, quantity, unitPrice }) => ({
        productId,
        quantity,
        unitPrice: MoneyResponse.from(unitPrice),
      })),
      pricing: {
        basePrice: MoneyResponse.from(basePrice),
        serviceFee: MoneyResponse.from(serviceFee),
        deliveryFee: MoneyResponse.from(deliveryFee),
        total: MoneyResponse.from(total),
      },
      delivery: { ...delivery },
      lastTransactionId,
      createdAt: createdAt.toISOString(),
    };
  }
}
