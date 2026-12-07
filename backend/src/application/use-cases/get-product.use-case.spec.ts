import { ProductInMemoryRepository } from '../../../test/utils/product.in-memory-repository';
import { buildProduct } from '../../../test/utils/product';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { GetProductUseCase } from './get-product.use-case';

describe('GetProductUseCase', () => {
  const bear = buildProduct();
  const useCase = new GetProductUseCase(new ProductInMemoryRepository([bear]));

  it('returns the requested product', async () => {
    expect(unwrap(await useCase.execute(bear.properties.id))).toBe(bear);
  });

  it('fails when the product does not exist', async () => {
    expect(unwrapError(await useCase.execute('unknown'))).toEqual({
      type: 'PRODUCT_NOT_FOUND',
      productId: 'unknown',
    });
  });
});
