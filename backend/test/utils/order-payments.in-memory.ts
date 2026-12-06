import { OrderPayments } from '../../src/application/ports/out/order-payments';
import { PersistenceError } from '../../src/application/ports/out/persistence.error';
import { Order } from '../../src/domain/order/order';
import { OrderError } from '../../src/domain/order/order.errors';
import { Transaction } from '../../src/domain/transaction/transaction';
import { AsyncResult } from '../../src/shared/async-result';
import { Result } from '../../src/shared/result';
import { OrderInMemoryRepository } from './order.in-memory-repository';
import { TransactionInMemoryRepository } from './transaction.in-memory-repository';

type Outcome = AsyncResult<void, OrderError | PersistenceError>;

/** Applies the same conditions as the real adapter, all or nothing, on in-memory data. */
export class OrderPaymentsInMemory implements OrderPayments {
  constructor(
    private readonly orders: OrderInMemoryRepository,
    private readonly transactions: TransactionInMemoryRepository,
    /** Units available by product id. */
    readonly stock: Map<string, number>,
  ) {}

  reserve(order: Order, transaction: Transaction): Outcome {
    if (this.orders.orders.get(order.properties.id)?.properties.status !== 'PENDING_PAYMENT') {
      return fail({ type: 'ORDER_STATE_CHANGED' });
    }
    const short = order.properties.items.find(
      ({ productId, quantity }) => (this.stock.get(productId) ?? 0) < quantity,
    );
    if (short) {
      return fail({ type: 'STOCK_UNAVAILABLE', productId: short.productId });
    }

    order.properties.items.forEach(({ productId, quantity }) =>
      this.stock.set(productId, (this.stock.get(productId) ?? 0) - quantity),
    );
    this.orders.orders.set(order.properties.id, order);
    this.transactions.transactions.set(transaction.properties.id, transaction);
    return succeed();
  }

  settle(order: Order, transaction: Transaction): Outcome {
    const stored = this.orders.orders.get(order.properties.id)?.properties;
    const pending =
      this.transactions.transactions.get(transaction.properties.id)?.properties.status === 'PENDING';
    if (
      stored?.status !== 'PAYMENT_IN_PROGRESS' ||
      stored.lastTransactionId !== order.properties.lastTransactionId ||
      !pending
    ) {
      return fail({ type: 'ORDER_STATE_CHANGED' });
    }

    if (order.properties.status === 'PENDING_PAYMENT') {
      order.properties.items.forEach(({ productId, quantity }) =>
        this.stock.set(productId, (this.stock.get(productId) ?? 0) + quantity),
      );
    }
    this.orders.orders.set(order.properties.id, order);
    this.transactions.transactions.set(transaction.properties.id, transaction);
    return succeed();
  }
}

const succeed = (): Outcome => AsyncResult.from(Result.ok(undefined));
const fail = (error: OrderError): Outcome => AsyncResult.from(Result.err(error));
