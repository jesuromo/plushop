import { buildProduct } from '../../../test/utils/product';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { Product, ProductProperties } from './product';

describe('Product', () => {
  const bear = buildProduct();

  it('creates a product with valid data', () => {
    expect(unwrap(Product.create(bear.properties)).properties).toEqual(bear.properties);
  });

  it.each<[Partial<ProductProperties>, string]>([
    [{ id: ' ' }, 'id is required'],
    [{ name: '' }, 'name is required'],
    [{ stock: -1 }, 'stock must be a non-negative integer'],
    [{ stock: 1.5 }, 'stock must be a non-negative integer'],
  ])('rejects %p', (override, reason) => {
    expect(unwrapError(Product.create({ ...bear.properties, ...override }))).toEqual({
      type: 'INVALID_PRODUCT',
      reason,
    });
  });

  it.each([1, 3])('allows buying %p units when there is enough stock', (quantity) => {
    expect(unwrap(bear.ensureAvailable(quantity))).toBe(bear);
  });

  it.each([0, -1, 1.5])('rejects the invalid quantity %p', (quantity) => {
    expect(unwrapError(bear.ensureAvailable(quantity))).toEqual({ type: 'INVALID_QUANTITY', quantity });
  });

  it('rejects buying more units than available', () => {
    expect(unwrapError(bear.ensureAvailable(4))).toEqual({
      type: 'INSUFFICIENT_STOCK',
      productId: 'bear-01',
      requested: 4,
      available: 3,
    });
  });
});
