import { Body, Controller, Get, Logger, Param, Post } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { CreateTransactionPort } from '../../../application/ports/in/create-transaction.port';
import { GetTransactionPort } from '../../../application/ports/in/get-transaction.port';
import { toHttpException } from '../errors/to-http-exception';
import { OrderIdParams } from '../order/order-id.params';
import { CreateTransactionRequest } from './create-transaction.request';
import { TransactionIdParams } from './transaction-id.params';
import { TransactionResponse } from './transaction.response';

@ApiTags('transactions')
@Controller()
export class TransactionsController {
  private readonly logger = new Logger(TransactionsController.name);

  constructor(
    private readonly createTransaction: CreateTransactionPort,
    private readonly getTransaction: GetTransactionPort,
  ) {}

  @Post('orders/:orderId/transactions')
  @ApiCreatedResponse({ type: TransactionResponse, description: 'The payment attempt, still pending' })
  @ApiBadRequestResponse({ description: 'Invalid order id, card token or acceptance token' })
  @ApiNotFoundResponse({ description: 'The order does not exist' })
  @ApiConflictResponse({ description: 'The order is already paid or has a payment in progress' })
  @ApiUnprocessableEntityResponse({ description: 'The gateway refused the payment request' })
  @ApiBadGatewayResponse({ description: 'The gateway did not answer' })
  async create(
    @Param() { orderId }: OrderIdParams,
    @Body() { cardToken, installments, acceptanceToken }: CreateTransactionRequest,
  ): Promise<TransactionResponse> {
    return (
      await this.createTransaction.execute({
        orderId,
        cardToken,
        installments: installments ?? 1,
        acceptanceToken,
      })
    ).match(
      (transaction) => {
        const { id, status } = transaction.properties;
        this.logger.log(`Payment attempt started: transaction ${id}, order ${orderId}, status ${status}`);
        return TransactionResponse.from(transaction);
      },
      (error) => {
        throw toHttpException(error);
      },
    );
  }

  @Get('transactions/:transactionId')
  @ApiOkResponse({
    type: TransactionResponse,
    description: 'The payment attempt. While it is pending, the gateway is asked and the order is updated.',
  })
  @ApiBadRequestResponse({ description: 'Malformed transaction id' })
  @ApiNotFoundResponse({ description: 'The transaction does not exist' })
  @ApiBadGatewayResponse({ description: 'The gateway did not answer' })
  async findOne(@Param() { transactionId }: TransactionIdParams): Promise<TransactionResponse> {
    return (await this.getTransaction.execute(transactionId)).match(
      (transaction) => {
        const { id, orderId, status } = transaction.properties;
        if (status !== 'PENDING') {
          this.logger.log(`Payment attempt finished: transaction ${id}, order ${orderId}, status ${status}`);
        }
        return TransactionResponse.from(transaction);
      },
      (error) => {
        throw toHttpException(error);
      },
    );
  }
}
