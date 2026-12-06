import { FixedClock } from '../../../test/utils/fakes';
import { buildOrder } from '../../../test/utils/order';
import { OrderPaymentsInMemory } from '../../../test/utils/order-payments.in-memory';
import { OrderInMemoryRepository } from '../../../test/utils/order.in-memory-repository';
import { FakePaymentGateway } from '../../../test/utils/payment-gateway.fake';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { buildTransaction } from '../../../test/utils/transaction';
import { TransactionInMemoryRepository } from '../../../test/utils/transaction.in-memory-repository';
import { Result } from '../../shared/result';
import { GetTransactionUseCase } from './get-transaction.use-case';

describe('GetTransactionUseCase', () => {
  const now = new Date('2026-12-05T10:00:00Z');
  const answer = (status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR') =>
    Result.ok({ gatewayTransactionId: 'gw-1', status, data: { data: { id: 'gw-1', status } } });

  /** An order with an attempt in progress and its stock already taken, like after a payment request. */
  const build = (transactionOverrides = {}) => {
    const order = unwrap(buildOrder().startPayment('transaction-01', now));
    const orders = new OrderInMemoryRepository([order]);
    const transaction = buildTransaction({ gatewayTransactionId: 'gw-1', ...transactionOverrides });
    const transactions = new TransactionInMemoryRepository();
    transactions.transactions.set('transaction-01', transaction);
    const units = new Map([['bear-01', 2]]);
    const gateway = new FakePaymentGateway();
    const useCase = new GetTransactionUseCase(
      transactions,
      orders,
      new OrderPaymentsInMemory(orders, transactions, units),
      gateway,
      new FixedClock(),
    );
    return { orders, transactions, units, gateway, useCase };
  };

  it('fails when the transaction does not exist', async () => {
    const { useCase } = build();

    expect(unwrapError(await useCase.execute('unknown'))).toEqual({
      type: 'TRANSACTION_NOT_FOUND',
      transactionId: 'unknown',
    });
  });

  it('pays the order and keeps the stock when the gateway approved the payment', async () => {
    const { orders, units, gateway, useCase } = build();
    gateway.chargeReply = answer('APPROVED');

    const transaction = unwrap(await useCase.execute('transaction-01'));

    expect(transaction.properties).toMatchObject({
      status: 'APPROVED',
      gatewayData: { data: { id: 'gw-1', status: 'APPROVED' } },
    });
    expect(orders.orders.get('order-01')?.properties).toMatchObject({
      status: 'PAID',
      delivery: { status: 'ASSIGNED' },
    });
    expect(units.get('bear-01')).toBe(2);
  });

  it.each(['DECLINED', 'ERROR'] as const)(
    'frees the order and gives the stock back when the payment is %s',
    async (status) => {
      const { orders, units, gateway, useCase } = build();
      gateway.chargeReply = answer(status);

      expect(unwrap(await useCase.execute('transaction-01')).properties.status).toBe(status);
      expect(orders.orders.get('order-01')?.properties).toMatchObject({
        status: 'PENDING_PAYMENT',
        lastTransactionId: 'transaction-01',
      });
      expect(units.get('bear-01')).toBe(3);
    },
  );

  it('changes nothing while the gateway still says pending', async () => {
    const { orders, units, gateway, useCase } = build();
    gateway.chargeReply = answer('PENDING');

    expect(unwrap(await useCase.execute('transaction-01')).properties.status).toBe('PENDING');
    expect(orders.orders.get('order-01')?.properties.status).toBe('PAYMENT_IN_PROGRESS');
    expect(units.get('bear-01')).toBe(2);
  });

  it('does not ask the gateway about a finished transaction or one it never accepted', async () => {
    const finished = build({ status: 'APPROVED' });
    const unaccepted = build({ gatewayTransactionId: undefined });
    const spies = [finished, unaccepted].map(({ gateway }) => jest.spyOn(gateway, 'findPayment'));

    expect(unwrap(await finished.useCase.execute('transaction-01')).properties.status).toBe('APPROVED');
    expect(unwrap(await unaccepted.useCase.execute('transaction-01')).properties.status).toBe('PENDING');
    spies.forEach((spy) => expect(spy).not.toHaveBeenCalled());
  });

  it('reports a gateway failure and leaves the transaction pending', async () => {
    const { transactions, gateway, useCase } = build();
    gateway.chargeReply = Result.err({ type: 'GATEWAY_UNAVAILABLE', reason: 'HTTP 500' });

    expect(unwrapError(await useCase.execute('transaction-01')).type).toBe('GATEWAY_UNAVAILABLE');
    expect(transactions.transactions.get('transaction-01')?.properties.status).toBe('PENDING');
  });

  it('settles only once when two requests ask at the same time', async () => {
    const { units, gateway, useCase } = build();
    gateway.chargeReply = answer('DECLINED');

    const results = await Promise.all([useCase.execute('transaction-01'), useCase.execute('transaction-01')]);

    expect(results.map((r) => unwrap(r).properties.status)).toEqual(['DECLINED', 'DECLINED']);
    expect(units.get('bear-01')).toBe(3);
  });

  it('fails when the order of the transaction is missing', async () => {
    const { orders, gateway, useCase } = build();
    gateway.chargeReply = answer('APPROVED');
    orders.orders.clear();

    expect(unwrapError(await useCase.execute('transaction-01'))).toEqual({
      type: 'ORDER_NOT_FOUND',
      orderId: 'order-01',
    });
  });
});
