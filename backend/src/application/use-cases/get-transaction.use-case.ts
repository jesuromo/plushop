import { Injectable } from '@nestjs/common';
import { FinalTransactionStatus, GatewayData, Transaction } from '../../domain/transaction/transaction';
import { AsyncResult } from '../../shared/async-result';
import { Result } from '../../shared/result';
import { GetTransactionError, GetTransactionPort } from '../ports/in/get-transaction.port';
import { Clock } from '../ports/out/clock';
import { OrderPayments } from '../ports/out/order-payments';
import { OrderRepository } from '../ports/out/order.repository';
import { PaymentGateway } from '../ports/out/payment-gateway';
import { TransactionRepository } from '../ports/out/transaction.repository';

/** When the gateway reports an outcome, the transaction, the order and the stock are updated in one atomic write. */
@Injectable()
export class GetTransactionUseCase implements GetTransactionPort {
  constructor(
    private readonly transactionRepository: TransactionRepository,
    private readonly orderRepository: OrderRepository,
    private readonly orderPayments: OrderPayments,
    private readonly paymentGateway: PaymentGateway,
    private readonly clock: Clock,
  ) {}

  execute(transactionId: string): AsyncResult<Transaction, GetTransactionError> {
    return this.find(transactionId).andThen((transaction) =>
      this.refresh(transaction).orElse(
        // Another request closed the attempt first: what it stored is the answer.
        (error): AsyncResult<Transaction, GetTransactionError> | Result<never, GetTransactionError> =>
          error.type === 'ORDER_STATE_CHANGED' ? this.find(transactionId) : Result.err(error),
      ),
    );
  }

  private find(transactionId: string): AsyncResult<Transaction, GetTransactionError> {
    return this.transactionRepository
      .findById(transactionId)
      .andThen((transaction) =>
        Result.fromNullable(transaction, { type: 'TRANSACTION_NOT_FOUND', transactionId }),
      );
  }

  private refresh(transaction: Transaction): AsyncResult<Transaction, GetTransactionError> {
    const { status, gatewayTransactionId } = transaction.properties;
    if (status !== 'PENDING' || !gatewayTransactionId) {
      return AsyncResult.from(Result.ok(transaction));
    }

    return this.paymentGateway
      .findPayment(gatewayTransactionId)
      .andThen((payment) =>
        payment.status === 'PENDING'
          ? Result.ok(transaction)
          : this.settle(transaction, payment.status, payment.data),
      );
  }

  private settle(
    transaction: Transaction,
    status: FinalTransactionStatus,
    gatewayData: GatewayData,
  ): AsyncResult<Transaction, GetTransactionError> {
    const now = this.clock.now();
    const { id, orderId } = transaction.properties;

    return this.orderRepository
      .findById(orderId)
      .andThen((order) => Result.fromNullable(order, { type: 'ORDER_NOT_FOUND', orderId }))
      .andThen((order) =>
        transaction.finalize(status, gatewayData, now).andThen((ended) => {
          const settled = status === 'APPROVED' ? order.markPaid(id, now) : order.releasePayment(id, now);
          return settled.map((settledOrder) => ({ ended, settledOrder }));
        }),
      )
      .andThen(({ ended, settledOrder }) => this.orderPayments.settle(settledOrder, ended).map(() => ended));
  }
}
