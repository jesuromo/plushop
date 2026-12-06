import { Logger } from '@nestjs/common';
import { toHttpException } from './to-http-exception';

describe('toHttpException', () => {
  beforeEach(() => jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined));

  it.each([
    [{ type: 'PRODUCT_NOT_FOUND' as const, productId: 'x' }, 404],
    [{ type: 'INVALID_QUANTITY' as const, quantity: 0 }, 400],
    [{ type: 'INSUFFICIENT_STOCK' as const, productId: 'x', requested: 2, available: 1 }, 409],
    [{ type: 'INVALID_PRODUCT' as const, reason: 'secret detail' }, 500],
    [{ type: 'PERSISTENCE_ERROR' as const, cause: new Error('secret detail') }, 500],
    [{ type: 'PERSISTENCE_ERROR' as const, cause: 'secret detail' }, 500],
  ])('maps %p to status %p', (error, status) => {
    const exception = toHttpException(error);

    expect(exception.getStatus()).toBe(status);
    expect(JSON.stringify(exception.getResponse())).not.toContain('secret detail');
  });
});
