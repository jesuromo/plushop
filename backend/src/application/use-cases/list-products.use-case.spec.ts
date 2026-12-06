import { ProductInMemoryRepository } from '../../../test/utils/product.in-memory-repository';
import { buildProduct } from '../../../test/utils/product';
import { unwrap } from '../../../test/utils/result';
import { ListProductsUseCase } from './list-products.use-case';

describe('ListProductsUseCase', () => {
  it('returns every product', async () => {
    const products = [buildProduct(), buildProduct({ id: 'panda-01', name: 'Panda' })];
    const useCase = new ListProductsUseCase(new ProductInMemoryRepository(products));

    expect(unwrap(await useCase.execute())).toEqual(products);
  });

  it('returns an empty list when there are no products', async () => {
    const useCase = new ListProductsUseCase(new ProductInMemoryRepository());

    expect(unwrap(await useCase.execute())).toEqual([]);
  });
});
