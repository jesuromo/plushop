import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { Entity } from 'electrodb';

export function createOrderEntity(client: DynamoDBDocumentClient, table: string) {
  return new Entity(
    {
      model: { service: 'plushop', entity: 'order', version: '1' },
      attributes: {
        orderId: { type: 'string', required: true },
        customerId: { type: 'string', required: true },
        items: {
          type: 'list',
          required: true,
          items: {
            type: 'map',
            properties: {
              productId: { type: 'string', required: true },
              quantity: { type: 'number', required: true },
              unitPriceInCents: { type: 'number', required: true },
            },
          },
        },
        currency: { type: 'string', required: true },
        serviceFeeInCents: { type: 'number', required: true },
        deliveryFeeInCents: { type: 'number', required: true },
        address: { type: 'string', required: true },
        city: { type: 'string', required: true },
        notes: { type: 'string' },
        deliveryStatus: { type: ['PENDING', 'ASSIGNED'] as const, required: true },
        status: { type: ['PENDING_PAYMENT', 'PAYMENT_IN_PROGRESS', 'PAID'] as const, required: true },
        lastTransactionId: { type: 'string' },
        createdAt: { type: 'string', required: true },
        updatedAt: { type: 'string', required: true },
      },
      indexes: {
        byId: { pk: { field: 'pk', composite: ['orderId'] } },
      },
    },
    { client, table },
  );
}

export type OrderEntity = ReturnType<typeof createOrderEntity>;
