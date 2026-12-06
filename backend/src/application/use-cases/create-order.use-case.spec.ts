import { buildCustomer } from '../../../test/utils/customer';
import { CustomerInMemoryRepository } from '../../../test/utils/customer.in-memory-repository';
import { FixedClock, FixedFeesProvider, SequentialIdGenerator } from '../../../test/utils/fakes';
import { cop } from '../../../test/utils/money';
import { OrderInMemoryRepository } from '../../../test/utils/order.in-memory-repository';
import { buildProduct } from '../../../test/utils/product';
import { ProductInMemoryRepository } from '../../../test/utils/product.in-memory-repository';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { AsyncResult } from '../../shared/async-result';
import { Result } from '../../shared/result';
import { CreateOrderInput } from '../ports/in/create-order.port';
import { CreateOrderUseCase } from './create-order.use-case';

describe('CreateOrderUseCase', () => {
  const bear = buildProduct({ price: cop(8_500_000), stock: 3 });
  const panda = buildProduct({ id: 'panda-01', name: 'Panda', price: cop(9_900_000), stock: 1 });
  const input: CreateOrderInput = {
    customerId: 'customer-01',
    items: [{ productId: 'bear-01', quantity: 2 }],
    delivery: { address: 'Calle 1 # 2-3', city: 'Bogota' },
  };

  const build = () => {
    const orders = new OrderInMemoryRepository();
    const products = new ProductInMemoryRepository([bear, panda]);
    const useCase = new CreateOrderUseCase(
      new CustomerInMemoryRepository([buildCustomer()]),
      products,
      orders,
      new FixedFeesProvider(),
      new SequentialIdGenerator(),
      new FixedClock(),
    );
    return { orders, products, useCase };
  };

  it('creates and stores an order priced from the current product prices', async () => {
    const { orders, useCase } = build();

    const order = unwrap(await useCase.execute(input));

    expect(order.properties).toMatchObject({
      id: 'id-1',
      customerId: 'customer-01',
      status: 'PENDING_PAYMENT',
      items: [{ productId: 'bear-01', quantity: 2, unitPrice: cop(8_500_000) }],
      delivery: { address: 'Calle 1 # 2-3', city: 'Bogota', status: 'PENDING' },
      createdAt: new Date('2026-12-05T10:00:00Z'),
    });
    expect(order.pricing.total).toEqual(cop(18_300_000));
    expect(orders.orders.get('id-1')).toBe(order);
  });

  it('adds up several products', async () => {
    const { useCase } = build();

    const order = unwrap(
      await useCase.execute({
        ...input,
        items: [
          { productId: 'bear-01', quantity: 2 },
          { productId: 'panda-01', quantity: 1 },
        ],
      }),
    );

    expect(order.pricing.basePrice).toEqual(cop(26_900_000));
  });

  it('does not take the stock yet', async () => {
    const { products, useCase } = build();
    unwrap(await useCase.execute(input));

    expect(unwrap(await products.findById('bear-01'))?.properties.stock).toBe(3);
  });

  it('fails when the customer does not exist', async () => {
    const { orders, useCase } = build();

    expect(unwrapError(await useCase.execute({ ...input, customerId: 'unknown' }))).toEqual({
      type: 'CUSTOMER_NOT_FOUND',
      customerId: 'unknown',
    });
    expect(orders.orders.size).toBe(0);
  });

  it('fails when a product does not exist', async () => {
    const { useCase } = build();

    const error = unwrapError(
      await useCase.execute({ ...input, items: [{ productId: 'unknown', quantity: 1 }] }),
    );

    expect(error).toEqual({ type: 'PRODUCT_NOT_FOUND', productId: 'unknown' });
  });

  it('fails when there is not enough stock', async () => {
    const { orders, useCase } = build();

    const error = unwrapError(
      await useCase.execute({ ...input, items: [{ productId: 'panda-01', quantity: 2 }] }),
    );

    expect(error).toEqual({ type: 'INSUFFICIENT_STOCK', productId: 'panda-01', requested: 2, available: 1 });
    expect(orders.orders.size).toBe(0);
  });

  it('fails when the quantity is not valid', async () => {
    const { useCase } = build();

    const error = unwrapError(
      await useCase.execute({ ...input, items: [{ productId: 'bear-01', quantity: 0 }] }),
    );

    expect(error.type).toBe('INVALID_QUANTITY');
  });

  it('fails without items', async () => {
    const { useCase } = build();

    expect(unwrapError(await useCase.execute({ ...input, items: [] }))).toEqual({
      type: 'INVALID_ORDER',
      reason: 'at least one item is required',
    });
  });

  it('fails when a product is repeated', async () => {
    const { useCase } = build();
    const items = [
      { productId: 'bear-01', quantity: 1 },
      { productId: 'bear-01', quantity: 1 },
    ];

    expect(unwrapError(await useCase.execute({ ...input, items })).type).toBe('INVALID_ORDER');
  });

  it('propagates persistence errors', async () => {
    const { orders, useCase } = build();
    const error = { type: 'PERSISTENCE_ERROR' as const, cause: 'connection lost' };
    jest.spyOn(orders, 'create').mockReturnValue(AsyncResult.from(Result.err(error)));

    expect(unwrapError(await useCase.execute(input))).toEqual(error);
  });
});
