import { ApiProperty } from '@nestjs/swagger';
import { Money } from '../../../shared/money';

export class MoneyResponse {
  @ApiProperty({ example: 8500000, description: 'Amount in minor units (cents)' })
  amountInCents: number;

  @ApiProperty({ example: 'COP', description: 'ISO 4217 code' })
  currency: string;

  static from(money: Money): MoneyResponse {
    return { amountInCents: money.amountInCents, currency: money.currency };
  }
}
