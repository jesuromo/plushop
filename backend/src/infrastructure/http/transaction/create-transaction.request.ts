import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Matches, Max, Min } from 'class-validator';

export class CreateTransactionRequest {
  @ApiProperty({ description: 'Single-use card token created by the browser with the gateway public key' })
  @Matches(/^[\w-]{5,100}$/, { message: 'cardToken is not valid' })
  cardToken: string;

  @ApiProperty({ description: 'Token of the gateway terms, accepted by the buyer in the browser' })
  @Matches(/^[\w.-]{10,4000}$/, { message: 'acceptanceToken is not valid' })
  acceptanceToken: string;

  @ApiPropertyOptional({ default: 1, minimum: 1, maximum: 36 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(36)
  installments?: number;
}
