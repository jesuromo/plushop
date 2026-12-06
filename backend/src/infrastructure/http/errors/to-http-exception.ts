import {
  BadRequestException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PersistenceError } from '../../../application/ports/out/persistence.error';
import { ProductError } from '../../../domain/product/product.errors';

const logger = new Logger('HttpError');

export function toHttpException(error: ProductError | PersistenceError): HttpException {
  switch (error.type) {
    case 'PRODUCT_NOT_FOUND':
      return new NotFoundException(`Product "${error.productId}" was not found`);
    case 'INVALID_QUANTITY':
      return new BadRequestException(`Invalid quantity: ${error.quantity}`);
    case 'INSUFFICIENT_STOCK':
      return new ConflictException(`Only ${error.available} units are available`);
    case 'INVALID_PRODUCT':
      logger.error(`Invalid product: ${error.reason}`);
      return new InternalServerErrorException();
    case 'PERSISTENCE_ERROR':
      logger.error('Persistence failure', error.cause instanceof Error ? error.cause.stack : error.cause);
      return new InternalServerErrorException();
  }
}
