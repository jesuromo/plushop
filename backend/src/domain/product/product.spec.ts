import { unwrap, unwrapError } from '../../../test/utils/result';
import { Money } from '../../shared/money';
import { Product, ProductProperties } from './product';

describe('Product', () => {
  const props: ProductProperties = {
    id: 'bear-01',
    name: 'Teddy Bear',
    description: 'A soft brown bear',
    price: unwrap(Money.create(8500000, 'COP')),
    stock: 3,
    imageUrl: '/images/bear.webp',
  };

  const bear = () => unwrap(Product.create(props));

  it('creates a product with valid data', () => {
    const product = bear();

    expect(product.properties).toMatchObject({
      id: props.id,
      name: props.name,
      description: props.description,
      price: props.price,
      stock: props.stock,
      imageUrl: props.imageUrl,
    });
  });

  it.each<[Partial<ProductProperties>, string]>([
    [{ id: ' ' }, 'id is required'],
    [{ name: '' }, 'name is required'],
    [{ stock: -1 }, 'stock must be a non-negative integer'],
    [{ stock: 1.5 }, 'stock must be a non-negative integer'],
  ])('rejects %p', (override, reason) => {
    expect(unwrapError(Product.create({ ...props, ...override }))).toEqual({
      type: 'INVALID_PRODUCT',
      reason,
    });
  });

  it.each([1, 3])('allows buying %p units when there is enough stock', (quantity) => {
    const product = bear();

    expect(unwrap(product.ensureAvailable(quantity))).toBe(product);
  });

  it.each([0, -1, 1.5])('rejects the invalid quantity %p', (quantity) => {
    expect(unwrapError(bear().ensureAvailable(quantity))).toEqual({ type: 'INVALID_QUANTITY', quantity });
  });

  it('rejects buying more units than available', () => {
    expect(unwrapError(bear().ensureAvailable(4))).toEqual({
      type: 'INSUFFICIENT_STOCK',
      productId: 'bear-01',
      requested: 4,
      available: 3,
    });
  });
});
