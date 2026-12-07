import { buildCustomer } from '../../../test/utils/customer';
import { CustomerInMemoryRepository } from '../../../test/utils/customer.in-memory-repository';
import { FixedClock, SequentialIdGenerator } from '../../../test/utils/fakes';
import { buildOrder } from '../../../test/utils/order';
import { OrderPaymentsInMemory } from '../../../test/utils/order-payments.in-memory';
import { OrderInMemoryRepository } from '../../../test/utils/order.in-memory-repository';
import { FakePaymentGateway, gatewayAnswer } from '../../../test/utils/payment-gateway.fake';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { TransactionInMemoryRepository } from '../../../test/utils/transaction.in-memory-repository';
import { AsyncResult } from '../../shared/async-result';
import { Result } from '../../shared/result';
import { CreateTransactionUseCase } from './create-transaction.use-case';

describe('CreateTransactionUseCase', () => {
  const input = {
    orderId: 'order-01',
    cardToken: 'tok_1',
    installments: 3,
    acceptanceToken: 'acc_1',
  };

  const build = (order = buildOrder(), stock = 3) => {
    const orders = new OrderInMemoryRepository([order]);
    const transactions = new TransactionInMemoryRepository();
    const gateway = new FakePaymentGateway();
    const customers = new CustomerInMemoryRepository([buildCustomer()]);
    const units = new Map([['bear-01', stock]]);
    const payments = new OrderPaymentsInMemory(orders, transactions, units);
    const useCase = new CreateTransactionUseCase(
      orders,
      customers,
      transactions,
      payments,
      gateway,
      new SequentialIdGenerator(),
      new FixedClock(),
    );
    return { orders, transactions, gateway, customers, units, payments, useCase };
  };

  const storedOrder = (orders: OrderInMemoryRepository) => orders.orders.get('order-01')?.properties;

  it('reserves the order and its stock, records the attempt and charges the gateway', async () => {
    const { orders, transactions, gateway, units, useCase } = build();

    const transaction = unwrap(await useCase.execute(input));

    expect(transaction.properties).toMatchObject({
      id: 'id-1',
      orderId: 'order-01',
      status: 'PENDING',
      gatewayTransactionId: 'gw-1',
      amount: { amountInCents: 9_800_000, currency: 'COP' },
    });
    expect(transactions.transactions.get('id-1')).toBe(transaction);
    expect(storedOrder(orders)).toMatchObject({ status: 'PAYMENT_IN_PROGRESS', lastTransactionId: 'id-1' });
    expect(units.get('bear-01')).toBe(2);
    expect(gateway.charges).toEqual([
      {
        reference: 'id-1',
        amount: transaction.properties.amount,
        customerEmail: 'ana@example.com',
        cardToken: 'tok_1',
        installments: 3,
        acceptanceToken: 'acc_1',
      },
    ]);
  });

  it('fails when the order does not exist', async () => {
    const { useCase } = build();

    expect(unwrapError(await useCase.execute({ ...input, orderId: 'unknown' }))).toEqual({
      type: 'ORDER_NOT_FOUND',
      orderId: 'unknown',
    });
  });

  it('fails when the customer of the order does not exist', async () => {
    const { customers, gateway, useCase } = build();
    customers.customers.clear();

    expect(unwrapError(await useCase.execute(input))).toEqual({
      type: 'CUSTOMER_NOT_FOUND',
      customerId: 'customer-01',
    });
    expect(gateway.charges).toHaveLength(0);
  });

  it('does not charge when the stock ran out', async () => {
    const { orders, gateway, useCase } = build(buildOrder(), 0);

    expect(unwrapError(await useCase.execute(input))).toEqual({
      type: 'STOCK_UNAVAILABLE',
      productId: 'bear-01',
    });
    expect(storedOrder(orders)?.status).toBe('PENDING_PAYMENT');
    expect(gateway.charges).toHaveLength(0);
  });

  it('rejects a second attempt while one is in progress, without charging again', async () => {
    const { gateway, units, useCase } = build();
    unwrap(await useCase.execute(input));

    expect(unwrapError(await useCase.execute(input))).toEqual({ type: 'PAYMENT_IN_PROGRESS' });
    expect(gateway.charges).toHaveLength(1);
    expect(units.get('bear-01')).toBe(2);
  });

  it('charges only once when two requests arrive at the same time', async () => {
    const { gateway, units, useCase } = build();

    const results = await Promise.all([useCase.execute(input), useCase.execute(input)]);

    expect(
      results
        .map((r) =>
          r.match(
            () => 'ok',
            (e) => e.type,
          ),
        )
        .sort(),
    ).toEqual(['ORDER_STATE_CHANGED', 'ok']);
    expect(gateway.charges).toHaveLength(1);
    expect(units.get('bear-01')).toBe(2);
  });

  it('rejects an order that is already paid', async () => {
    const paid = unwrap(unwrap(buildOrder().startPayment('old', new Date())).markPaid('old', new Date()));
    const { gateway, useCase } = build(paid);

    expect(unwrapError(await useCase.execute(input))).toEqual({ type: 'ORDER_NOT_PAYABLE', status: 'PAID' });
    expect(gateway.charges).toHaveLength(0);
  });

  it('ends the attempt, frees the order and gives the stock back when the gateway refuses the request', async () => {
    const { orders, transactions, gateway, units, useCase } = build();
    gateway.chargeReply = Result.err({ type: 'GATEWAY_REJECTED', reason: 'INPUT_VALIDATION_ERROR' });

    expect(unwrapError(await useCase.execute(input))).toEqual({
      type: 'GATEWAY_REJECTED',
      reason: 'INPUT_VALIDATION_ERROR',
    });
    expect(transactions.transactions.get('id-1')?.properties).toMatchObject({
      status: 'ERROR',
      gatewayData: { rejection: 'INPUT_VALIDATION_ERROR' },
    });
    expect(storedOrder(orders)).toMatchObject({ status: 'PENDING_PAYMENT', lastTransactionId: 'id-1' });
    expect(units.get('bear-01')).toBe(3);

    gateway.chargeReply = gatewayAnswer('PENDING');
    expect(unwrap(await useCase.execute(input)).properties.id).toBe('id-2');
  });

  it('keeps the attempt pending without gateway id, the order reserved and the stock taken when the gateway does not answer', async () => {
    const { orders, transactions, gateway, units, useCase } = build();
    gateway.chargeReply = Result.err({ type: 'GATEWAY_UNAVAILABLE', reason: 'ECONNABORTED' });

    expect(unwrapError(await useCase.execute(input)).type).toBe('GATEWAY_UNAVAILABLE');
    const { status, gatewayTransactionId } = transactions.transactions.get('id-1')!.properties;
    expect({ status, gatewayTransactionId }).toEqual({ status: 'PENDING', gatewayTransactionId: undefined });
    expect(storedOrder(orders)?.status).toBe('PAYMENT_IN_PROGRESS');
    expect(units.get('bear-01')).toBe(2);
  });

  it('reports the failure when a refused attempt cannot be closed', async () => {
    const { payments, gateway, useCase } = build();
    gateway.chargeReply = Result.err({ type: 'GATEWAY_REJECTED', reason: 'X' });
    const failure = { type: 'PERSISTENCE_ERROR' as const, cause: 'down' };
    jest.spyOn(payments, 'settle').mockReturnValue(AsyncResult.from(Result.err(failure)));

    expect(unwrapError(await useCase.execute(input))).toEqual(failure);
  });

  it('reports a failure saving the gateway id', async () => {
    const { transactions, useCase } = build();
    const failure = { type: 'PERSISTENCE_ERROR' as const, cause: 'down' };
    jest.spyOn(transactions, 'update').mockReturnValue(AsyncResult.from(Result.err(failure)));

    expect(unwrapError(await useCase.execute(input))).toEqual(failure);
  });
});
