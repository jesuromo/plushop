import { Body, Controller, Param, Post } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { CreateTransactionPort } from '../../../application/ports/in/create-transaction.port';
import { toHttpException } from '../errors/to-http-exception';
import { OrderIdParams } from '../order/order-id.params';
import { CreateTransactionRequest } from './create-transaction.request';
import { TransactionResponse } from './transaction.response';

@ApiTags('transactions')
@Controller()
export class TransactionsController {
  constructor(private readonly createTransaction: CreateTransactionPort) {}

  @Post('orders/:orderId/transactions')
  @ApiCreatedResponse({ type: TransactionResponse, description: 'The payment attempt, still pending' })
  @ApiBadRequestResponse({ description: 'Invalid order id or card token' })
  @ApiNotFoundResponse({ description: 'The order does not exist' })
  @ApiConflictResponse({ description: 'The order is already paid or has a payment in progress' })
  @ApiUnprocessableEntityResponse({ description: 'The gateway refused the payment request' })
  @ApiBadGatewayResponse({ description: 'The gateway did not answer' })
  async create(
    @Param() { orderId }: OrderIdParams,
    @Body() { cardToken, installments }: CreateTransactionRequest,
  ): Promise<TransactionResponse> {
    return (
      await this.createTransaction.execute({ orderId, cardToken, installments: installments ?? 1 })
    ).match(
      (transaction) => TransactionResponse.from(transaction),
      (error) => {
        throw toHttpException(error);
      },
    );
  }
}
