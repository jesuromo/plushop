import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { Entity } from 'electrodb';

export function createProductEntity(client: DynamoDBDocumentClient, table: string) {
  return new Entity(
    {
      model: { service: 'plushop', entity: 'product', version: '1' },
      attributes: {
        productId: { type: 'string', required: true },
        name: { type: 'string', required: true },
        description: { type: 'string', required: true },
        priceInCents: { type: 'number', required: true },
        currency: { type: 'string', required: true },
        stock: { type: 'number', required: true },
        imageUrl: { type: 'string', required: true },
      },
      indexes: {
        byId: { pk: { field: 'pk', composite: ['productId'] } },
      },
    },
    { client, table },
  );
}

export type ProductEntity = ReturnType<typeof createProductEntity>;
