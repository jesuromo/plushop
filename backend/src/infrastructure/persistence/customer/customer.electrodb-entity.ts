import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { Entity } from 'electrodb';

export function createCustomerEntity(client: DynamoDBDocumentClient, table: string) {
  return new Entity(
    {
      model: { service: 'plushop', entity: 'customer', version: '1' },
      attributes: {
        customerId: { type: 'string', required: true },
        name: { type: 'string', required: true },
        email: { type: 'string', required: true },
        phone: { type: 'string', required: true },
      },
      indexes: {
        byId: { pk: { field: 'pk', composite: ['customerId'] } },
      },
    },
    { client, table },
  );
}

export type CustomerEntity = ReturnType<typeof createCustomerEntity>;
