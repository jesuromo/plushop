import { INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { CustomerRepository } from '../src/application/ports/out/customer.repository';
import { OrderPayments } from '../src/application/ports/out/order-payments';
import { OrderRepository } from '../src/application/ports/out/order.repository';
import { PaymentGateway } from '../src/application/ports/out/payment-gateway';
import { ProductRepository } from '../src/application/ports/out/product.repository';
import { TransactionRepository } from '../src/application/ports/out/transaction.repository';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/infrastructure/http/configure-app';
import { Result } from '../src/shared/result';
import { buildCustomer } from './utils/customer';
import { CustomerInMemoryRepository } from './utils/customer.in-memory-repository';
import { buildOrder } from './utils/order';
import { OrderPaymentsInMemory } from './utils/order-payments.in-memory';
import { OrderInMemoryRepository } from './utils/order.in-memory-repository';
import { FakePaymentGateway, gatewayAnswer } from './utils/payment-gateway.fake';
import { ProductInMemoryRepository } from './utils/product.in-memory-repository';
import { TransactionInMemoryRepository } from './utils/transaction.in-memory-repository';

describe('Transactions API', () => {
  let app: INestApplication<App>;
  const gateway = new FakePaymentGateway();
  const orders = new OrderInMemoryRepository();
  const units = new Map<string, number>();
  const newOrderId = (suffix: string) => `3f6c0f1e-8f4e-4b0e-9a57-6f1f4d2b7c${suffix}`;

  beforeAll(async () => {
    const transactions = new TransactionInMemoryRepository();
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ProductRepository)
      .useValue(new ProductInMemoryRepository())
      .overrideProvider(CustomerRepository)
      .useValue(new CustomerInMemoryRepository([buildCustomer()]))
      .overrideProvider(OrderRepository)
      .useValue(orders)
      .overrideProvider(TransactionRepository)
      .useValue(transactions)
      .overrideProvider(OrderPayments)
      .useValue(new OrderPaymentsInMemory(orders, transactions, units))
      .overrideProvider(PaymentGateway)
      .useValue(gateway)
      .compile();

    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    gateway.chargeReply = gatewayAnswer('PENDING');
    gateway.paymentReply = gatewayAnswer('PENDING');
    gateway.charges.length = 0;
    units.set('bear-01', 5);
  });

  afterAll(() => app.close());

  const addOrder = (suffix: string) => {
    const id = newOrderId(suffix);
    orders.orders.set(id, buildOrder({ id }));
    return id;
  };
  const accepted = { acceptanceToken: 'acc.test.token' };
  const pay = (id: string, body: object = { cardToken: 'tok_test_123' }) =>
    request(app.getHttpServer())
      .post(`/orders/${id}/transactions`)
      .send({ ...accepted, ...body });
  const read = (path: string) => request(app.getHttpServer()).get(path);

  it('starts a payment attempt that stays pending, and refuses a second one', async () => {
    const id = addOrder('11');

    const response = await pay(id, { cardToken: 'tok_test_123', installments: 2 }).expect(201);

    expect(response.body).toMatchObject({
      orderId: id,
      status: 'PENDING',
      gatewayTransactionId: 'gw-1',
      amount: { amountInCents: 9_800_000, currency: 'COP' },
    });
    expect(gateway.charges[0]).toMatchObject({ cardToken: 'tok_test_123', installments: 2, ...accepted });

    await pay(id, { cardToken: 'tok_test_456' }).expect(409);
    expect(gateway.charges).toHaveLength(1);
  });

  it('completes the payment when the transaction is read after the gateway approved it', async () => {
    const id = addOrder('12');
    const created = await pay(id).expect(201);
    const transactionId = (created.body as { id: string }).id;

    await read(`/transactions/${transactionId}`)
      .expect(200)
      .expect(({ body: stillPending }) => {
        expect((stillPending as { status: string }).status).toBe('PENDING');
      });

    gateway.paymentReply = gatewayAnswer('APPROVED');
    const approved = await read(`/transactions/${transactionId}`).expect(200);

    expect(approved.body).toMatchObject({ id: transactionId, status: 'APPROVED' });
    expect(orders.orders.get(id)?.properties).toMatchObject({
      status: 'PAID',
      delivery: { status: 'ASSIGNED' },
    });
    await pay(id).expect(409);
  });

  it('allows paying again after the payment was declined', async () => {
    const id = addOrder('13');
    const created = await pay(id).expect(201);
    gateway.paymentReply = gatewayAnswer('DECLINED');

    await read(`/transactions/${(created.body as { id: string }).id}`).expect(200);

    await pay(id).expect(201);
  });

  it('answers 404 for an unknown order or transaction', async () => {
    await pay(newOrderId('99')).expect(404);
    await read('/transactions/3f6c0f1e-8f4e-4b0e-9a57-6f1f4d2b7c99').expect(404);
  });

  it('answers 409 when the stock ran out', async () => {
    units.set('bear-01', 0);
    const id = addOrder('14');

    await pay(id).expect(409);
    expect(gateway.charges).toHaveLength(0);
  });

  it.each<[string, object]>([
    ['an empty body', { cardToken: undefined, acceptanceToken: undefined }],
    ['a malformed acceptance token', { acceptanceToken: 'bad token!' }],
    ['no acceptance token', { acceptanceToken: undefined }],
    ['a malformed card token', { cardToken: 'bad token!' }],
    ['zero installments', { cardToken: 'tok_test_123', installments: 0 }],
    ['a field that is not allowed', { cardToken: 'tok_test_123', amount: 1 }],
  ])('rejects a payment with %s', async (_case, body) => {
    await pay(addOrder('15'), body).expect(400);
  });

  it('rejects malformed ids', async () => {
    await pay('not-a-uuid').expect(400);
    await read('/transactions/not-a-uuid').expect(400);
  });

  it('logs the payment events, never the card token', async () => {
    const log = jest.spyOn(Logger.prototype, 'log');
    const id = addOrder('18');
    const created = await pay(id, { cardToken: 'tok_secret_999' }).expect(201);
    const transactionId = (created.body as { id: string }).id;
    gateway.paymentReply = gatewayAnswer('APPROVED');
    await read(`/transactions/${transactionId}`).expect(200);

    const lines = log.mock.calls.map(([message]) => String(message));
    expect(lines).toContain(
      `Payment attempt started: transaction ${transactionId}, order ${id}, status PENDING`,
    );
    expect(lines).toContain(
      `Payment attempt finished: transaction ${transactionId}, order ${id}, status APPROVED`,
    );
    expect(lines.join('\n')).not.toContain('tok_secret_999');
  });

  it('logs the client errors with the request, without the values that were sent', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn');

    await pay(addOrder('19'), { cardToken: 'bad token!' }).expect(400);
    await read('/transactions/3f6c0f1e-8f4e-4b0e-9a57-6f1f4d2b7c99').expect(404);

    const lines = warn.mock.calls.map(([message]) => String(message));
    expect(lines.some((line) => /^POST \/orders\/.+\/transactions 400: .*cardToken/.test(line))).toBe(true);
    expect(lines).toContain(
      'GET /transactions/3f6c0f1e-8f4e-4b0e-9a57-6f1f4d2b7c99 404: Transaction "3f6c0f1e-8f4e-4b0e-9a57-6f1f4d2b7c99" was not found',
    );
    expect(lines.join('\n')).not.toContain('bad token!');
  });

  it('hides what the gateway said when it refuses or does not answer', async () => {
    gateway.chargeReply = Result.err({ type: 'GATEWAY_REJECTED', reason: 'secret detail' });
    const refused = await pay(addOrder('16')).expect(422);
    expect(refused.text).not.toContain('secret detail');

    gateway.chargeReply = Result.err({ type: 'GATEWAY_UNAVAILABLE', reason: 'secret detail' });
    const unavailable = await pay(addOrder('17')).expect(502);
    expect(unavailable.text).not.toContain('secret detail');
  });
});
