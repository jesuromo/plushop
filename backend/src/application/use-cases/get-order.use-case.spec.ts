import { buildOrder } from '../../../test/utils/order';
import { OrderInMemoryRepository } from '../../../test/utils/order.in-memory-repository';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { GetOrderUseCase } from './get-order.use-case';

describe('GetOrderUseCase', () => {
  const order = buildOrder();
  const useCase = new GetOrderUseCase(new OrderInMemoryRepository([order]));

  it('returns the requested order', async () => {
    expect(unwrap(await useCase.execute('order-01'))).toBe(order);
  });

  it('fails when the order does not exist', async () => {
    expect(unwrapError(await useCase.execute('unknown'))).toEqual({
      type: 'ORDER_NOT_FOUND',
      orderId: 'unknown',
    });
  });
});
