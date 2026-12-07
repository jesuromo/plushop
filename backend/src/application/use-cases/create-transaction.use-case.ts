import { Injectable } from '@nestjs/common';
import { Customer } from '../../domain/customer/customer';
import { Order } from '../../domain/order/order';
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

interface Reserved {
  order: Order;
  transaction: Transaction;
}

/**
 * Reserves the order and its stock, then charges the gateway. The outcome of the payment arrives later, so the
 * transaction is returned still pending.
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
      .andThen((order) => Result.fromNullable(order, { type: 'ORDER_NOT_FOUND', orderId: input.orderId }))
      .andThen((order) => {
        const { customerId } = order.properties;
        return this.customerRepository
          .findById(customerId)
          .andThen((customer) => Result.fromNullable(customer, { type: 'CUSTOMER_NOT_FOUND', customerId }))
          .andThen((customer) =>
            this.reserve(order).andThen((reserved) => this.charge(reserved, customer, input)),
          );
      });
  }

  private reserve(order: Order): AsyncResult<Reserved, CreateTransactionError> {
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
    ).andThen((reserved) =>
      this.orderPayments.reserve(reserved.order, reserved.transaction).map(() => reserved),
    );
  }

  private charge(
    { order, transaction }: Reserved,
    customer: Customer,
    input: CreateTransactionInput,
  ): AsyncResult<Transaction, CreateTransactionError> {
    return this.paymentGateway
      .charge({
        reference: transaction.properties.id,
        amount: transaction.properties.amount,
        customerEmail: customer.properties.email,
        cardToken: input.cardToken,
        installments: input.installments,
        acceptanceToken: input.acceptanceToken,
      })
      .orElse((error) => this.closeRefused({ order, transaction }, error))
      .andThen((payment) =>
        transaction.withGatewayTransactionId(payment.gatewayTransactionId, this.clock.now()),
      )
      .andThen((updated) => this.transactionRepository.update(updated));
  }

  /**
   * A refused request charged nothing, so the attempt ends and the order is payable again with its stock
   * returned. When the gateway does not answer, the charge may still have gone through: the attempt stays
   * pending and the order reserved (see Known limitations in the README).
   */
  private closeRefused(
    { order, transaction }: Reserved,
    error: PaymentGatewayError,
  ): AsyncResult<never, CreateTransactionError> {
    if (error.type === 'GATEWAY_UNAVAILABLE') {
      return AsyncResult.from(Result.err(error));
    }

    const now = this.clock.now();
    return AsyncResult.from(
      transaction
        .finalize('ERROR', { rejection: error.reason }, now)
        .andThen((ended) =>
          order.releasePayment(ended.properties.id, now).map((released) => ({ ended, released })),
        ),
    )
      .andThen(({ ended, released }) => this.orderPayments.settle(released, ended))
      .andThen(() => Result.err(error));
  }
}
