import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { CustomerRepository } from '../src/application/ports/out/customer.repository';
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
import { OrderInMemoryRepository } from './utils/order.in-memory-repository';
import { FakePaymentGateway } from './utils/payment-gateway.fake';
import { ProductInMemoryRepository } from './utils/product.in-memory-repository';
import { TransactionInMemoryRepository } from './utils/transaction.in-memory-repository';

describe('Transactions API', () => {
  let app: INestApplication<App>;
  const gateway = new FakePaymentGateway();
  const orderId = '3f6c0f1e-8f4e-4b0e-9a57-6f1f4d2b7c11';

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ProductRepository)
      .useValue(new ProductInMemoryRepository())
      .overrideProvider(CustomerRepository)
      .useValue(new CustomerInMemoryRepository([buildCustomer()]))
      .overrideProvider(OrderRepository)
      .useValue(new OrderInMemoryRepository([buildOrder({ id: orderId })]))
      .overrideProvider(TransactionRepository)
      .useValue(new TransactionInMemoryRepository())
      .overrideProvider(PaymentGateway)
      .useValue(gateway)
      .compile();

    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  const pay = (id: string, body: object) =>
    request(app.getHttpServer()).post(`/orders/${id}/transactions`).send(body);

  it('starts a payment attempt that stays pending, and refuses a second one', async () => {
    const response = await pay(orderId, { cardToken: 'tok_test_123', installments: 2 }).expect(201);

    expect(response.body).toMatchObject({
      orderId,
      status: 'PENDING',
      gatewayTransactionId: 'gw-1',
      amount: { amountInCents: 9_800_000, currency: 'COP' },
    });
    expect(gateway.charges[0]).toMatchObject({ cardToken: 'tok_test_123', installments: 2 });

    await pay(orderId, { cardToken: 'tok_test_456' }).expect(409);
    expect(gateway.charges).toHaveLength(1);
  });

  it('answers 404 for an unknown order', () =>
    pay('3f6c0f1e-8f4e-4b0e-9a57-6f1f4d2b7c99', { cardToken: 'tok_test_123' }).expect(404));

  it('rejects malformed requests', async () => {
    await pay('not-a-uuid', { cardToken: 'tok_test_123' }).expect(400);
    await pay(orderId, {}).expect(400);
    await pay(orderId, { cardToken: 'bad token!' }).expect(400);
    await pay(orderId, { cardToken: 'tok_test_123', installments: 0 }).expect(400);
    await pay(orderId, { cardToken: 'tok_test_123', amount: 1 }).expect(400);
  });

  it('hides what the gateway said when it refuses or does not answer', async () => {
    const other = '3f6c0f1e-8f4e-4b0e-9a57-6f1f4d2b7c22';
    const module = app.get<OrderInMemoryRepository>(OrderRepository);
    module.orders.set(other, buildOrder({ id: other }));
    gateway.chargeReply = Result.err({ type: 'GATEWAY_REJECTED', reason: 'secret detail' });

    const refused = await pay(other, { cardToken: 'tok_test_123' }).expect(422);
    expect(refused.text).not.toContain('secret detail');

    gateway.chargeReply = Result.err({ type: 'GATEWAY_UNAVAILABLE', reason: 'secret detail' });
    const unavailable = await pay(other, { cardToken: 'tok_test_123' }).expect(502);
    expect(unavailable.text).not.toContain('secret detail');
  });
});
