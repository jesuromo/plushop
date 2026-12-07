import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { CustomerRepository } from '../src/application/ports/out/customer.repository';
import { OrderRepository } from '../src/application/ports/out/order.repository';
import { ProductRepository } from '../src/application/ports/out/product.repository';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/infrastructure/http/configure-app';
import { CustomerInMemoryRepository } from './utils/customer.in-memory-repository';
import { cop } from './utils/money';
import { OrderInMemoryRepository } from './utils/order.in-memory-repository';
import { buildProduct } from './utils/product';
import { ProductInMemoryRepository } from './utils/product.in-memory-repository';

describe('Orders API', () => {
  let app: INestApplication<App>;
  const customer = { name: 'Ana Perez', email: 'ana@example.com', phone: '3001234567' };
  const delivery = { address: 'Calle 1 # 2-3', city: 'Bogota' };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ProductRepository)
      .useValue(new ProductInMemoryRepository([buildProduct({ price: cop(8_500_000), stock: 3 })]))
      .overrideProvider(CustomerRepository)
      .useValue(new CustomerInMemoryRepository())
      .overrideProvider(OrderRepository)
      .useValue(new OrderInMemoryRepository())
      .compile();

    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  const http = () => request(app.getHttpServer());
  const createCustomer = async () =>
    (await http().post('/customers').send(customer).expect(201)).body as { id: string };

  it('creates a customer, an order with its price breakdown, and reads it back', async () => {
    const { id: customerId } = await createCustomer();

    const created = await http()
      .post('/orders')
      .send({ customerId, items: [{ productId: 'bear-01', quantity: 2 }], delivery })
      .expect(201);

    expect(created.body).toMatchObject({
      status: 'PENDING_PAYMENT',
      customerId,
      items: [
        { productId: 'bear-01', quantity: 2, unitPrice: { amountInCents: 8_500_000, currency: 'COP' } },
      ],
      pricing: {
        basePrice: { amountInCents: 17_000_000 },
        serviceFee: { amountInCents: 300_000 },
        deliveryFee: { amountInCents: 1_000_000 },
        total: { amountInCents: 18_300_000, currency: 'COP' },
      },
      delivery: { ...delivery, status: 'PENDING' },
    });

    const { id } = created.body as { id: string };
    await http().get(`/orders/${id}`).expect(200, created.body);
  });

  it('exposes the delivery of an order, which starts pending', async () => {
    const { id: customerId } = await createCustomer();
    const created = await http()
      .post('/orders')
      .send({
        customerId,
        items: [{ productId: 'bear-01', quantity: 2 }],
        delivery: { ...delivery, notes: 'Front desk' },
      })
      .expect(201);
    const orderId = (created.body as { id: string }).id;

    await http()
      .get(`/deliveries/${orderId}`)
      .expect(200, {
        orderId,
        status: 'PENDING',
        address: 'Calle 1 # 2-3',
        city: 'Bogota',
        notes: 'Front desk',
        items: [{ productId: 'bear-01', quantity: 2 }],
      });
    await http().get('/deliveries/3f6c0f1e-8f4e-4b0e-9a57-6f1f4d2b7c11').expect(404);
    await http().get('/deliveries/not-a-uuid').expect(400);
  });

  it('answers 404 for an unknown customer, product or order', async () => {
    const { id: customerId } = await createCustomer();
    const items = [{ productId: 'bear-01', quantity: 1 }];

    await http()
      .post('/orders')
      .send({ customerId: '3f6c0f1e-8f4e-4b0e-9a57-6f1f4d2b7c11', items, delivery })
      .expect(404);
    await http()
      .post('/orders')
      .send({ customerId, items: [{ productId: 'unknown', quantity: 1 }], delivery })
      .expect(404);
    await http().get('/orders/3f6c0f1e-8f4e-4b0e-9a57-6f1f4d2b7c11').expect(404);
  });

  it('answers 409 when there is not enough stock', async () => {
    const { id: customerId } = await createCustomer();

    await http()
      .post('/orders')
      .send({ customerId, items: [{ productId: 'bear-01', quantity: 4 }], delivery })
      .expect(409);
  });

  it.each<[string, object]>([
    ['a malformed email', { ...customer, email: 'nope' }],
    ['a field that is not allowed', { ...customer, admin: true }],
  ])('rejects a customer with %s', async (_case, body) => {
    await http().post('/customers').send(body).expect(400);
  });

  it.each<[string, object]>([
    ['a malformed customer id', { customerId: 'nope' }],
    ['no items', { items: [] }],
    ['a quantity of zero', { items: [{ productId: 'bear-01', quantity: 0 }] }],
    ['an empty delivery', { delivery: { address: '', city: '' } }],
  ])('rejects an order with %s', async (_case, override) => {
    const { id: customerId } = await createCustomer();
    const items = [{ productId: 'bear-01', quantity: 1 }];

    await http()
      .post('/orders')
      .send({ customerId, items, delivery, ...override })
      .expect(400);
  });

  it('rejects a malformed order id', () => http().get('/orders/not-a-uuid').expect(400));
});
