import {
  BadRequestException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ApiError } from './api-error';

const logger = new Logger('HttpError');

/** Translates the error rail into an HTTP response. Internal details are logged, never returned. */
export function toHttpException(error: ApiError): HttpException {
  switch (error.type) {
    case 'PRODUCT_NOT_FOUND':
      return new NotFoundException(`Product "${error.productId}" was not found`);
    case 'CUSTOMER_NOT_FOUND':
      return new NotFoundException(`Customer "${error.customerId}" was not found`);
    case 'ORDER_NOT_FOUND':
      return new NotFoundException(`Order "${error.orderId}" was not found`);
    case 'INVALID_QUANTITY':
      return new BadRequestException(`Invalid quantity: ${error.quantity}`);
    case 'INVALID_CUSTOMER':
    case 'INVALID_ORDER':
      return new BadRequestException(error.reason);
    case 'NO_ITEMS':
      return new BadRequestException('At least one item is required');
    case 'INVALID_AMOUNT':
      return new BadRequestException('The amount is not valid');
    case 'INSUFFICIENT_STOCK':
      return new ConflictException(`Only ${error.available} units are available`);
    case 'ORDER_NOT_PAYABLE':
      return new ConflictException('The order is already paid');
    case 'PAYMENT_IN_PROGRESS':
      return new ConflictException('The order already has a payment in progress');
    case 'INVALID_PRODUCT':
      logger.error(`Invalid product: ${error.reason}`);
      return new InternalServerErrorException();
    case 'UNKNOWN_PAYMENT':
    case 'UNSUPPORTED_CURRENCY':
    case 'CURRENCY_MISMATCH':
      logger.error(`Unexpected failure: ${JSON.stringify(error)}`);
      return new InternalServerErrorException();
    case 'PERSISTENCE_ERROR':
      logger.error('Persistence failure', error.cause instanceof Error ? error.cause.stack : error.cause);
      return new InternalServerErrorException();
  }
}
