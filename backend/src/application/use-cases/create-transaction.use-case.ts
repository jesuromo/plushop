import { Injectable } from '@nestjs/common';
import { Customer } from '../../domain/customer/customer';
import { CustomerError } from '../../domain/customer/customer.errors';
import { Order } from '../../domain/order/order';
import { OrderError } from '../../domain/order/order.errors';
import { Transaction } from '../../domain/transaction/transaction';
import { AsyncResult } from '../../shared/async-result';
import { Result } from '../../shared/result';
import {
  CreateTransactionError,
  CreateTransactionInput,
  CreateTransactionPort,
} from '../ports/in/create-transaction.port';
import { Clock } from '../ports/out/clock';
import { CustomerRepository } from '../ports/out/customer.repository';
import { IdGenerator } from '../ports/out/id-generator';
import { OrderPayments } from '../ports/out/order-payments';
import { OrderRepository } from '../ports/out/order.repository';
import { PaymentGateway, PaymentGatewayError } from '../ports/out/payment-gateway';
import { TransactionRepository } from '../ports/out/transaction.repository';

type Outcome = Result<Transaction, CreateTransactionError>;

/**
 * Starts a payment attempt: reserves the order and its stock, then charges the gateway.
 * The outcome of the payment arrives later, so the transaction is returned still pending.
 */
@Injectable()
export class CreateTransactionUseCase implements CreateTransactionPort {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly customerRepository: CustomerRepository,
    private readonly transactionRepository: TransactionRepository,
    private readonly orderPayments: OrderPayments,
    private readonly paymentGateway: PaymentGateway,
    private readonly idGenerator: IdGenerator,
    private readonly clock: Clock,
  ) {}

  execute(input: CreateTransactionInput): AsyncResult<Transaction, CreateTransactionError> {
    return this.orderRepository
      .findById(input.orderId)
      .andThen((order): Result<Order, OrderError> =>
        order ? Result.ok(order) : Result.err({ type: 'ORDER_NOT_FOUND', orderId: input.orderId }),
      )
      .andThen((order) =>
        this.customerRepository
          .findById(order.properties.customerId)
          .andThen((customer): Result<Customer, CustomerError> =>
            customer
              ? Result.ok(customer)
              : Result.err({ type: 'CUSTOMER_NOT_FOUND', customerId: order.properties.customerId }),
          )
          .andThen((customer) =>
            this.reserve(order).andThen((reserved) => this.charge(reserved, customer, input)),
          ),
      );
  }

  /** Only one request can win: the write is conditional on the order still being payable. */
  private reserve(
    order: Order,
  ): AsyncResult<{ order: Order; transaction: Transaction }, CreateTransactionError> {
    const now = this.clock.now();
    const transactionId = this.idGenerator.next();

    return AsyncResult.from(
      order.startPayment(transactionId, now).andThen((reserved) =>
        Transaction.create({
          id: transactionId,
          orderId: reserved.properties.id,
          amount: reserved.pricing.total,
          createdAt: now,
          updatedAt: now,
        }).map((transaction) => ({ order: reserved, transaction })),
      ),
    ).andThen(({ order: reserved, transaction }) =>
      this.orderPayments.reserve(reserved, transaction).map(() => ({ order: reserved, transaction })),
    );
  }

  private charge(
    { order, transaction }: { order: Order; transaction: Transaction },
    customer: Customer,
    input: CreateTransactionInput,
  ): AsyncResult<Transaction, CreateTransactionError> {
    return AsyncResult.from(
      Promise.resolve(
        this.paymentGateway.charge({
          reference: transaction.properties.id,
          amount: transaction.properties.amount,
          customerEmail: customer.properties.email,
          cardToken: input.cardToken,
          installments: input.installments,
          acceptanceToken: input.acceptanceToken,
        }),
      ).then((answer): Promise<Outcome> =>
        answer.match(
          (payment) =>
            Promise.resolve(
              AsyncResult.from(
                transaction.withGatewayTransactionId(payment.gatewayTransactionId, this.clock.now()),
              )
                .andThen((updated) => this.transactionRepository.update(updated))
                .then((result): Outcome => result),
            ),
          (error) => this.handleGatewayError(order, transaction, error),
        ),
      ),
    );
  }

  /**
   * A refused request charged nothing, so the attempt ends and the order is payable again with its stock
   * returned. When the gateway does not answer, the charge may still have gone through: the attempt stays
   * pending and the order reserved until the real outcome is known.
   */
  private async handleGatewayError(
    order: Order,
    transaction: Transaction,
    error: PaymentGatewayError,
  ): Promise<Outcome> {
    if (error.type === 'GATEWAY_UNAVAILABLE') {
      return Result.err(error);
    }

    const now = this.clock.now();
    const closed = await AsyncResult.from(
      transaction
        .finalize('ERROR', { rejection: error.reason }, now)
        .andThen((ended) =>
          order.releasePayment(ended.properties.id, now).map((released) => ({ ended, released })),
        ),
    ).andThen(({ ended, released }) => this.orderPayments.settle(released, ended));

    return closed.match(
      (): Outcome => Result.err(error),
      (failure): Outcome => Result.err(failure),
    );
  }
}
