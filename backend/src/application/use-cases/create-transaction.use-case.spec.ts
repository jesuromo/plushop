import { buildCustomer } from '../../../test/utils/customer';
import { CustomerInMemoryRepository } from '../../../test/utils/customer.in-memory-repository';
import { FixedClock, SequentialIdGenerator } from '../../../test/utils/fakes';
import { buildOrder } from '../../../test/utils/order';
import { OrderInMemoryRepository } from '../../../test/utils/order.in-memory-repository';
import { FakePaymentGateway } from '../../../test/utils/payment-gateway.fake';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { TransactionInMemoryRepository } from '../../../test/utils/transaction.in-memory-repository';
import { AsyncResult } from '../../shared/async-result';
import { Result } from '../../shared/result';
import { CreateTransactionUseCase } from './create-transaction.use-case';

describe('CreateTransactionUseCase', () => {
  const input = { orderId: 'order-01', cardToken: 'tok_1', installments: 3 };

  const build = (order = buildOrder()) => {
    const orders = new OrderInMemoryRepository([order]);
    const transactions = new TransactionInMemoryRepository();
    const gateway = new FakePaymentGateway();
    const customers = new CustomerInMemoryRepository([buildCustomer()]);
    const useCase = new CreateTransactionUseCase(
      orders,
      customers,
      transactions,
      gateway,
      new SequentialIdGenerator(),
      new FixedClock(),
    );
    return { orders, transactions, gateway, customers, useCase };
  };

  const storedOrder = (orders: OrderInMemoryRepository) => orders.orders.get('order-01')?.properties;

  it('reserves the order, records the attempt and charges the gateway', async () => {
    const { orders, transactions, gateway, useCase } = build();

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
    expect(gateway.charges).toEqual([
      {
        reference: 'id-1',
        amount: transaction.properties.amount,
        customerEmail: 'ana@example.com',
        cardToken: 'tok_1',
        installments: 3,
      },
    ]);
  });

  it('fails when the order or its customer do not exist', async () => {
    const { customers, useCase } = build();
    customers.customers.clear();

    expect(unwrapError(await useCase.execute(input))).toEqual({
      type: 'CUSTOMER_NOT_FOUND',
      customerId: 'customer-01',
    });
    expect(unwrapError(await useCase.execute({ ...input, orderId: 'unknown' }))).toEqual({
      type: 'ORDER_NOT_FOUND',
      orderId: 'unknown',
    });
  });

  it('rejects a second attempt while one is in progress, without charging again', async () => {
    const { gateway, useCase } = build();
    unwrap(await useCase.execute(input));

    expect(unwrapError(await useCase.execute(input))).toEqual({ type: 'PAYMENT_IN_PROGRESS' });
    expect(gateway.charges).toHaveLength(1);
  });

  it('charges only once when two requests arrive at the same time', async () => {
    const { gateway, useCase } = build();

    const [first, second] = await Promise.all([useCase.execute(input), useCase.execute(input)]);

    expect(
      [first, second].filter((result) =>
        result.match(
          () => true,
          () => false,
        ),
      ),
    ).toHaveLength(1);
    expect(
      [first, second]
        .map((r) =>
          r.match(
            () => 'ok',
            (e) => e.type,
          ),
        )
        .sort(),
    ).toEqual(['ORDER_STATE_CHANGED', 'ok']);
    expect(gateway.charges).toHaveLength(1);
  });

  it('rejects an order that is already paid', async () => {
    const paid = unwrap(unwrap(buildOrder().startPayment('old', new Date())).markPaid('old', new Date()));
    const { gateway, useCase } = build(paid);

    expect(unwrapError(await useCase.execute(input))).toEqual({ type: 'ORDER_NOT_PAYABLE', status: 'PAID' });
    expect(gateway.charges).toHaveLength(0);
  });

  it('ends the attempt and frees the order when the gateway refuses the request', async () => {
    const { orders, transactions, gateway, useCase } = build();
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

    gateway.chargeReply = Result.ok({ gatewayTransactionId: 'gw-2', status: 'PENDING', data: {} });
    expect(unwrap(await useCase.execute(input)).properties.id).toBe('id-2');
  });

  it('keeps the attempt pending and the order reserved when the gateway does not answer', async () => {
    const { orders, transactions, gateway, useCase } = build();
    gateway.chargeReply = Result.err({ type: 'GATEWAY_UNAVAILABLE', reason: 'ECONNABORTED' });

    expect(unwrapError(await useCase.execute(input)).type).toBe('GATEWAY_UNAVAILABLE');
    expect(transactions.transactions.get('id-1')?.properties.status).toBe('PENDING');
    expect(storedOrder(orders)?.status).toBe('PAYMENT_IN_PROGRESS');
  });

  it('frees the order when the attempt cannot be recorded', async () => {
    const { orders, transactions, gateway, useCase } = build();
    const failure = { type: 'PERSISTENCE_ERROR' as const, cause: 'down' };
    jest.spyOn(transactions, 'create').mockReturnValue(AsyncResult.from(Result.err(failure)));

    expect(unwrapError(await useCase.execute(input))).toEqual(failure);
    expect(storedOrder(orders)?.status).toBe('PENDING_PAYMENT');
    expect(gateway.charges).toHaveLength(0);
  });

  it('reports the failure when a refused attempt cannot be recorded', async () => {
    const { transactions, gateway, useCase } = build();
    gateway.chargeReply = Result.err({ type: 'GATEWAY_REJECTED', reason: 'X' });
    const failure = { type: 'PERSISTENCE_ERROR' as const, cause: 'down' };
    jest.spyOn(transactions, 'update').mockReturnValue(AsyncResult.from(Result.err(failure)));

    expect(unwrapError(await useCase.execute(input))).toEqual(failure);
  });
});
