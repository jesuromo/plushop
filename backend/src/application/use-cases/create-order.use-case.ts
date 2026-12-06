import { Injectable } from '@nestjs/common';
import { Customer } from '../../domain/customer/customer';
import { CustomerError } from '../../domain/customer/customer.errors';
import { Order } from '../../domain/order/order';
import { OrderError } from '../../domain/order/order.errors';
import { OrderItem } from '../../domain/order/order-item';
import { PricingError } from '../../domain/pricing/pricing';
import { Product } from '../../domain/product/product';
import { ProductError } from '../../domain/product/product.errors';
import { AsyncResult } from '../../shared/async-result';
import { MoneyError } from '../../shared/money';
import { Result } from '../../shared/result';
import { CreateOrderError, CreateOrderInput, CreateOrderPort } from '../ports/in/create-order.port';
import { Clock } from '../ports/out/clock';
import { CustomerRepository } from '../ports/out/customer.repository';
import { FeesProvider } from '../ports/out/fees-provider';
import { IdGenerator } from '../ports/out/id-generator';
import { OrderRepository } from '../ports/out/order.repository';
import { PersistenceError } from '../ports/out/persistence.error';
import { ProductRepository } from '../ports/out/product.repository';

/** Prices an order and checks the stock. The stock is only taken when the order is paid. */
@Injectable()
export class CreateOrderUseCase implements CreateOrderPort {
  constructor(
    private readonly customerRepository: CustomerRepository,
    private readonly productRepository: ProductRepository,
    private readonly orderRepository: OrderRepository,
    private readonly feesProvider: FeesProvider,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
  ) {}

  execute(input: CreateOrderInput): AsyncResult<Order, CreateOrderError> {
    return this.customerRepository
      .findById(input.customerId)
      .andThen((customer): Result<Customer, CustomerError> =>
        customer
          ? Result.ok(customer)
          : Result.err({ type: 'CUSTOMER_NOT_FOUND', customerId: input.customerId }),
      )
      .andThen(() => this.loadItems(input.items))
      .andThen((items) => this.buildOrder(input, items))
      .andThen((order) => this.orderRepository.create(order));
  }

  private loadItems(
    requested: CreateOrderInput['items'],
  ): AsyncResult<OrderItem[], ProductError | PersistenceError> {
    return AsyncResult.all(
      requested.map(({ productId, quantity }) =>
        this.productRepository
          .findById(productId)
          .andThen((product): Result<Product, ProductError> =>
            product ? Result.ok(product) : Result.err({ type: 'PRODUCT_NOT_FOUND', productId }),
          )
          .andThen((product) => product.ensureAvailable(quantity))
          .map((product): OrderItem => ({ productId, quantity, unitPrice: product.properties.price })),
      ),
    );
  }

  private buildOrder(
    input: CreateOrderInput,
    items: OrderItem[],
  ): AsyncResult<Order, OrderError | PricingError | MoneyError> {
    return this.feesProvider.current().andThen((fees) => {
      const now = this.clock.now();
      return Order.create({
        id: this.idGenerator.next(),
        customerId: input.customerId,
        items,
        fees,
        delivery: input.delivery,
        createdAt: now,
        updatedAt: now,
      });
    });
  }
}
