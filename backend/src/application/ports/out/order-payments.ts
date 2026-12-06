import { Order } from '../../../domain/order/order';
import { OrderError } from '../../../domain/order/order.errors';
import { Transaction } from '../../../domain/transaction/transaction';
import { AsyncResult } from '../../../shared/async-result';
import { PersistenceError } from './persistence.error';

/**
 * The writes of a payment that must succeed or fail together: the order, its transaction and the stock.
 * Each one is atomic and conditional, so two requests can never both move the same order forward.
 */
export abstract class OrderPayments {
  /**
   * Starts a payment attempt: saves the order as in progress, creates the pending transaction and takes the
   * stock of every item. Fails with ORDER_STATE_CHANGED if the order is no longer payable, or with
   * STOCK_UNAVAILABLE if a product ran out.
   */
  abstract reserve(order: Order, transaction: Transaction): AsyncResult<void, OrderError | PersistenceError>;

  /**
   * Closes a payment attempt: saves the finalized transaction and the order that results from it (paid, or
   * payable again, which gives the stock back). Fails with ORDER_STATE_CHANGED if the attempt was already
   * closed by someone else.
   */
  abstract settle(order: Order, transaction: Transaction): AsyncResult<void, OrderError | PersistenceError>;
}
