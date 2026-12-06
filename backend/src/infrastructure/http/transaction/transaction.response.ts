import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Transaction, TransactionStatus } from '../../../domain/transaction/transaction';
import { MoneyResponse } from '../shared/money.response';

export class TransactionResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  orderId: string;

  @ApiProperty({ enum: ['PENDING', 'APPROVED', 'DECLINED', 'ERROR'] })
  status: TransactionStatus;

  @ApiProperty({ type: MoneyResponse })
  amount: MoneyResponse;

  @ApiPropertyOptional({ description: 'Id of the payment in the gateway, once it accepted the charge' })
  gatewayTransactionId?: string;

  @ApiProperty({ example: '2026-12-05T10:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-12-05T10:00:05.000Z' })
  updatedAt: string;

  static from(transaction: Transaction): TransactionResponse {
    const { id, orderId, status, amount, gatewayTransactionId, createdAt, updatedAt } =
      transaction.properties;
    return {
      id,
      orderId,
      status,
      amount: MoneyResponse.from(amount),
      gatewayTransactionId,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    };
  }
}
