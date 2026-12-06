import { Body, Controller, Post } from '@nestjs/common';
import { ApiBadRequestResponse, ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { CreateCustomerPort } from '../../../application/ports/in/create-customer.port';
import { toHttpException } from '../errors/to-http-exception';
import { CreateCustomerRequest } from './create-customer.request';
import { CustomerResponse } from './customer.response';

@ApiTags('customers')
@Controller('customers')
export class CustomersController {
  constructor(private readonly createCustomer: CreateCustomerPort) {}

  @Post()
  @ApiCreatedResponse({ type: CustomerResponse })
  @ApiBadRequestResponse({ description: 'Invalid customer data' })
  async create(@Body() request: CreateCustomerRequest): Promise<CustomerResponse> {
    return (await this.createCustomer.execute(request)).match(
      (customer) => CustomerResponse.from(customer),
      (error) => {
        throw toHttpException(error);
      },
    );
  }
}
