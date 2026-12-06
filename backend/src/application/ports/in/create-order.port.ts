import { CustomerError } from '../../../domain/customer/customer.errors';
import { Order } from '../../../domain/order/order';
import { OrderError } from '../../../domain/order/order.errors';
import { PricingError } from '../../../domain/pricing/pricing';
import { ProductError } from '../../../domain/product/product.errors';
import { AsyncResult } from '../../../shared/async-result';
import { MoneyError } from '../../../shared/money';
import { PersistenceError } from '../out/persistence.error';

export interface CreateOrderInput {
  customerId: string;
  items: { productId: string; quantity: number }[];
  delivery: { address: string; city: string; notes?: string };
}

export type CreateOrderError =
  CustomerError | ProductError | OrderError | PricingError | MoneyError | PersistenceError;

export abstract class CreateOrderPort {
  abstract execute(input: CreateOrderInput): AsyncResult<Order, CreateOrderError>;
}
