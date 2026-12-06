import { ProductInMemoryRepository } from '../../../test/utils/product.in-memory-repository';
import { buildProduct } from '../../../test/utils/product';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { AsyncResult } from '../../shared/async-result';
import { Result } from '../../shared/result';
import { GetProductUseCase } from './get-product.use-case';

describe('GetProductUseCase', () => {
  const bear = buildProduct();

  it('returns the requested product', async () => {
    const useCase = new GetProductUseCase(new ProductInMemoryRepository([bear]));

    expect(unwrap(await useCase.execute(bear.properties.id))).toBe(bear);
  });

  it('fails when the product does not exist', async () => {
    const useCase = new GetProductUseCase(new ProductInMemoryRepository([bear]));

    expect(unwrapError(await useCase.execute('unknown'))).toEqual({
      type: 'PRODUCT_NOT_FOUND',
      productId: 'unknown',
    });
  });

  it('propagates persistence errors', async () => {
    const error = { type: 'PERSISTENCE_ERROR' as const, cause: 'connection lost' };
    const repository = new ProductInMemoryRepository();
    jest.spyOn(repository, 'findById').mockReturnValue(AsyncResult.from(Result.err(error)));

    expect(unwrapError(await new GetProductUseCase(repository).execute(bear.properties.id))).toEqual(error);
  });
});
