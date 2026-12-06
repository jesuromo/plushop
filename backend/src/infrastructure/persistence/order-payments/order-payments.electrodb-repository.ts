import { TransactWriteCommand, DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { OrderPayments } from '../../../application/ports/out/order-payments';
import { PersistenceError } from '../../../application/ports/out/persistence.error';
import { Order } from '../../../domain/order/order';
import { OrderError } from '../../../domain/order/order.errors';
import { Transaction } from '../../../domain/transaction/transaction';
import { AsyncResult } from '../../../shared/async-result';
import { OrderEntity } from '../order/order.electrodb-entity';
import { toRecord as toOrderRecord } from '../order/order.mapper';
import { ProductEntity } from '../product/product.electrodb-entity';
import { TransactionEntity } from '../transaction/transaction.electrodb-entity';
import { toRecord as toTransactionRecord } from '../transaction/transaction.mapper';
import { toPersistenceError } from '../to-persistence-error';

type TransactItem = NonNullable<TransactWriteCommand['input']['TransactItems']>[number];
type StockUpdate = NonNullable<TransactItem['Update']>;

interface Entities {
  orders: OrderEntity;
  transactions: TransactionEntity;
  products: ProductEntity;
}

/** ElectroDB builds the parameters of an update as a loose record; DynamoDB accepts them as they are. */
function update(parameters: Record<string, unknown>): TransactItem {
  return { Update: parameters as StockUpdate };
}

/** One DynamoDB transaction for all the tables involved: it is applied completely or not at all. */
export class OrderPaymentsElectroDbRepository implements OrderPayments {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly entities: Entities,
  ) {}

  reserve(order: Order, transaction: Transaction): AsyncResult<void, OrderError | PersistenceError> {
    const { orders, transactions, products } = this.entities;
    const { items } = order.properties;

    const writes: TransactItem[] = [
      {
        Put: orders
          .put(toOrderRecord(order))
          .where(({ status }, { eq }) => eq(status, 'PENDING_PAYMENT'))
          .params(),
      },
      { Put: transactions.create(toTransactionRecord(transaction)).params() },
      ...items.map(({ productId, quantity }) =>
        update(
          products
            .patch({ productId })
            .subtract({ stock: quantity })
            .where(({ stock }, { gte }) => gte(stock, quantity))
            .params(),
        ),
      ),
    ];

    return this.write(writes, (failed) =>
      failed === 0
        ? { type: 'ORDER_STATE_CHANGED' }
        : failed >= 2
          ? { type: 'STOCK_UNAVAILABLE', productId: items[failed - 2].productId }
          : undefined,
    );
  }

  settle(order: Order, transaction: Transaction): AsyncResult<void, OrderError | PersistenceError> {
    const { orders, transactions, products } = this.entities;
    const { items, lastTransactionId } = order.properties;
    const giveStockBack = order.properties.status === 'PENDING_PAYMENT';

    const writes: TransactItem[] = [
      {
        Put: orders
          .put(toOrderRecord(order))
          .where(
            ({ status, lastTransactionId: current }, { eq }) =>
              `${eq(status, 'PAYMENT_IN_PROGRESS')} AND ${eq(current, lastTransactionId ?? '')}`,
          )
          .params(),
      },
      {
        Put: transactions
          .put(toTransactionRecord(transaction))
          .where(({ status }, { eq }) => eq(status, 'PENDING'))
          .params(),
      },
      ...(giveStockBack
        ? items.map(({ productId, quantity }) =>
            update(products.patch({ productId }).add({ stock: quantity }).params()),
          )
        : []),
    ];

    return this.write(writes, (failed) => (failed <= 1 ? { type: 'ORDER_STATE_CHANGED' } : undefined));
  }

  /**
   * DynamoDB reports which write of the transaction failed its condition. `explain` turns that position into
   * a domain error; anything it does not recognize is a persistence error.
   */
  private write(
    writes: TransactItem[],
    explain: (failedPosition: number) => OrderError | undefined,
  ): AsyncResult<void, OrderError | PersistenceError> {
    return AsyncResult.fromPromise(
      this.client.send(new TransactWriteCommand({ TransactItems: writes })).then(() => undefined),
      (cause): OrderError | PersistenceError => {
        const failed = failedCondition(cause);
        return (failed === undefined ? undefined : explain(failed)) ?? toPersistenceError(cause);
      },
    );
  }
}

/** Position of the first write whose condition was false, if the transaction was cancelled for that. */
function failedCondition(error: unknown): number | undefined {
  const reasons = (error as { CancellationReasons?: { Code?: string }[] } | undefined)?.CancellationReasons;
  const position = reasons?.findIndex((reason) => reason.Code === 'ConditionalCheckFailed');
  return position === undefined || position < 0 ? undefined : position;
}
