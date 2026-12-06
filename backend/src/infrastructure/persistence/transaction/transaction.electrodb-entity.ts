import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { Entity } from 'electrodb';

export function createTransactionEntity(client: DynamoDBDocumentClient, table: string) {
  return new Entity(
    {
      model: { service: 'plushop', entity: 'transaction', version: '1' },
      attributes: {
        transactionId: { type: 'string', required: true },
        orderId: { type: 'string', required: true },
        amountInCents: { type: 'number', required: true },
        currency: { type: 'string', required: true },
        status: { type: ['PENDING', 'APPROVED', 'DECLINED', 'ERROR'] as const, required: true },
        gatewayTransactionId: { type: 'string' },
        gatewayData: { type: 'any' },
        createdAt: { type: 'string', required: true },
        updatedAt: { type: 'string', required: true },
      },
      indexes: {
        byId: { pk: { field: 'pk', composite: ['transactionId'] } },
      },
    },
    { client, table },
  );
}

export type TransactionEntity = ReturnType<typeof createTransactionEntity>;
