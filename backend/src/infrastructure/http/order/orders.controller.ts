import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateOrderPort } from '../../../application/ports/in/create-order.port';
import { GetOrderPort } from '../../../application/ports/in/get-order.port';
import { toHttpException } from '../errors/to-http-exception';
import { CreateOrderRequest } from './create-order.request';
import { OrderIdParams } from './order-id.params';
import { OrderResponse } from './order.response';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly createOrder: CreateOrderPort,
    private readonly getOrder: GetOrderPort,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: OrderResponse, description: 'The order with its price breakdown' })
  @ApiBadRequestResponse({ description: 'Invalid order data' })
  @ApiNotFoundResponse({ description: 'The customer or a product does not exist' })
  @ApiConflictResponse({ description: 'There is not enough stock' })
  async create(@Body() request: CreateOrderRequest): Promise<OrderResponse> {
    return (await this.createOrder.execute(request)).match(
      (order) => OrderResponse.from(order),
      (error) => {
        throw toHttpException(error);
      },
    );
  }

  @Get(':orderId')
  @ApiOkResponse({ type: OrderResponse })
  @ApiBadRequestResponse({ description: 'Malformed order id' })
  @ApiNotFoundResponse({ description: 'The order does not exist' })
  async findOne(@Param() { orderId }: OrderIdParams): Promise<OrderResponse> {
    return (await this.getOrder.execute(orderId)).match(
      (order) => OrderResponse.from(order),
      (error) => {
        throw toHttpException(error);
      },
    );
  }
}
