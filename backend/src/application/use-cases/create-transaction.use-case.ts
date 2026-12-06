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
import { OrderRepository } from '../ports/out/order.repository';
import { PaymentGateway, PaymentGatewayError } from '../ports/out/payment-gateway';
import { TransactionRepository } from '../ports/out/transaction.repository';

type Outcome = Result<Transaction, CreateTransactionError>;

/**
 * Starts a payment attempt: reserves the order, records the transaction and charges the gateway.
 * The outcome of the payment arrives later, so the transaction is returned still pending.
 */
@Injectable()
export class CreateTransactionUseCase implements CreateTransactionPort {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly customerRepository: CustomerRepository,
    private readonly transactionRepository: TransactionRepository,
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
          .andThen((customer) => {
            const transactionId = this.idGenerator.next();
            return this.reserve(order, transactionId).andThen((reserved) =>
              AsyncResult.from(this.pay(transactionId, reserved, customer, input)),
            );
          }),
      );
  }

  /** Only one request can win the reservation: the write is conditional on the order still being payable. */
  private reserve(order: Order, transactionId: string) {
    return AsyncResult.from(order.startPayment(transactionId, this.clock.now())).andThen((reserved) =>
      this.orderRepository.update(reserved, 'PENDING_PAYMENT'),
    );
  }

  private async pay(
    transactionId: string,
    reserved: Order,
    customer: Customer,
    input: CreateTransactionInput,
  ): Promise<Outcome> {
    const now = this.clock.now();
    const created = AsyncResult.from(
      Transaction.create({
        id: transactionId,
        orderId: reserved.properties.id,
        amount: reserved.pricing.total,
        createdAt: now,
        updatedAt: now,
      }),
    ).andThen((transaction) => this.transactionRepository.create(transaction));

    return (await created).match(
      (transaction) => this.charge(transaction, reserved, customer, input),
      (error) => this.releaseAndFail(transactionId, reserved, error),
    );
  }

  private async charge(
    transaction: Transaction,
    reserved: Order,
    customer: Customer,
    input: CreateTransactionInput,
  ): Promise<Outcome> {
    const answer = await this.paymentGateway.charge({
      reference: transaction.properties.id,
      amount: transaction.properties.amount,
      customerEmail: customer.properties.email,
      cardToken: input.cardToken,
      installments: input.installments,
    });

    return answer.match(
      (payment) =>
        Promise.resolve(
          AsyncResult.from(
            transaction.withGatewayTransactionId(payment.gatewayTransactionId, this.clock.now()),
          )
            .andThen((updated) => this.transactionRepository.update(updated))
            .then((result): Outcome => result),
        ),
      (error) => this.handleGatewayError(transaction, reserved, error),
    );
  }

  /**
   * A refused request charged nothing, so the attempt ends and the order can be paid again. When the
   * gateway does not answer, the charge may still have gone through: the attempt stays pending and the
   * order reserved until the real outcome is known.
   */
  private async handleGatewayError(
    transaction: Transaction,
    reserved: Order,
    error: PaymentGatewayError,
  ): Promise<Outcome> {
    if (error.type === 'GATEWAY_UNAVAILABLE') {
      return Result.err(error);
    }

    const finalized = await AsyncResult.from(
      transaction.finalize('ERROR', { rejection: error.reason }, this.clock.now()),
    ).andThen((ended) => this.transactionRepository.update(ended));
    return finalized.match(
      () => this.releaseAndFail(transaction.properties.id, reserved, error),
      (failure) => Promise.resolve(Result.err(failure)),
    );
  }

  /** Best effort: if the order cannot be released the original error is still the one to report. */
  private async releaseAndFail(
    transactionId: string,
    reserved: Order,
    error: CreateTransactionError,
  ): Promise<Outcome> {
    await AsyncResult.from(reserved.releasePayment(transactionId, this.clock.now())).andThen((released) =>
      this.orderRepository.update(released, 'PAYMENT_IN_PROGRESS'),
    );
    return Result.err(error);
  }
}
