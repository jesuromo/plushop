import { Controller, Get, Param } from '@nestjs/common';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { GetOrderPort } from '../../../application/ports/in/get-order.port';
import { toHttpException } from '../errors/to-http-exception';
import { OrderIdParams } from '../order/order-id.params';
import { DeliveryResponse } from './delivery.response';

/** A delivery has no table of its own: it is the part of the order that says what goes where. */
@ApiTags('deliveries')
@Controller('deliveries')
export class DeliveriesController {
  constructor(private readonly getOrder: GetOrderPort) {}

  @Get(':orderId')
  @ApiOkResponse({ type: DeliveryResponse })
  @ApiBadRequestResponse({ description: 'Malformed order id' })
  @ApiNotFoundResponse({ description: 'The order does not exist' })
  async findOne(@Param() { orderId }: OrderIdParams): Promise<DeliveryResponse> {
    return (await this.getOrder.execute(orderId)).match(
      (order) => DeliveryResponse.from(order),
      (error) => {
        throw toHttpException(error);
      },
    );
  }
}
