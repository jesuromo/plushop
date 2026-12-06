import { INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { ProductRepository } from '../src/application/ports/out/product.repository';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/infrastructure/http/configure-app';
import { AsyncResult } from '../src/shared/async-result';
import { Result } from '../src/shared/result';
import { buildProduct } from './utils/product';
import { ProductInMemoryRepository } from './utils/product.in-memory-repository';

describe('Products API', () => {
  let app: INestApplication<App>;
  const repository = new ProductInMemoryRepository([buildProduct()]);
  const bear = {
    id: 'bear-01',
    name: 'Teddy Bear',
    description: 'A soft brown bear',
    price: { amountInCents: 8500000, currency: 'COP' },
    stock: 3,
    imageUrl: '/images/bear.webp',
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ProductRepository)
      .useValue(repository)
      .compile();

    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  const get = (path: string) => request(app.getHttpServer()).get(path);

  it('GET /products lists the catalog', () => get('/products').expect(200, [bear]));

  it('GET /products/:id returns one product', () => get('/products/bear-01').expect(200, bear));

  it('answers 404 for an unknown product', () => get('/products/unknown').expect(404));

  it('answers 400 for a malformed id', () => get('/products/NOT_VALID!').expect(400));

  it('hides internal details when persistence fails', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    jest
      .spyOn(repository, 'findAll')
      .mockReturnValueOnce(
        AsyncResult.from(Result.err({ type: 'PERSISTENCE_ERROR', cause: 'secret detail' })),
      );

    const response = await get('/products').expect(500);

    expect(response.text).not.toContain('secret detail');
  });

  it('sends security headers and only allows the configured origin', async () => {
    const response = await get('/products');

    expect(response.headers['strict-transport-security']).toBeDefined();
    expect(response.headers['content-security-policy']).toBeDefined();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('publishes the API documentation', async () => {
    const response = await get('/docs-json').expect(200);

    expect(Object.keys((response.body as { paths: object }).paths)).toEqual([
      '/products',
      '/products/{productId}',
      '/customers',
      '/orders',
      '/orders/{orderId}',
      '/deliveries/{orderId}',
      '/orders/{orderId}/transactions',
      '/transactions/{transactionId}',
    ]);
  });
});
