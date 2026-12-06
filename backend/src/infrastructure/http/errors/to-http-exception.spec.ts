import { Logger } from '@nestjs/common';
import { ApiError } from './api-error';
import { toHttpException } from './to-http-exception';

describe('toHttpException', () => {
  beforeEach(() => jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined));

  const cases: [ApiError, number][] = [
    [{ type: 'PRODUCT_NOT_FOUND', productId: 'x' }, 404],
    [{ type: 'CUSTOMER_NOT_FOUND', customerId: 'x' }, 404],
    [{ type: 'ORDER_NOT_FOUND', orderId: 'x' }, 404],
    [{ type: 'INVALID_QUANTITY', quantity: 0 }, 400],
    [{ type: 'INVALID_CUSTOMER', reason: 'email is not valid' }, 400],
    [{ type: 'INVALID_ORDER', reason: 'city is required' }, 400],
    [{ type: 'NO_ITEMS' }, 400],
    [{ type: 'INVALID_AMOUNT', amount: -1 }, 400],
    [{ type: 'INSUFFICIENT_STOCK', productId: 'x', requested: 2, available: 1 }, 409],
    [{ type: 'ORDER_NOT_PAYABLE', status: 'PAID' }, 409],
    [{ type: 'PAYMENT_IN_PROGRESS' }, 409],
    [{ type: 'ORDER_STATE_CHANGED' }, 409],
    [{ type: 'STOCK_UNAVAILABLE', productId: 'x' }, 409],
    [{ type: 'GATEWAY_REJECTED', reason: 'secret detail' }, 422],
    [{ type: 'GATEWAY_UNAVAILABLE', reason: 'secret detail' }, 502],
    [{ type: 'TRANSACTION_NOT_FOUND', transactionId: 'x' }, 404],
    [{ type: 'INVALID_TRANSACTION', reason: 'secret detail' }, 500],
    [{ type: 'TRANSACTION_ALREADY_FINALIZED', status: 'APPROVED' }, 500],
    [{ type: 'INVALID_PRODUCT', reason: 'secret detail' }, 500],
    [{ type: 'UNKNOWN_PAYMENT', transactionId: 'secret detail' }, 500],
    [{ type: 'UNSUPPORTED_CURRENCY', currency: 'secret detail' }, 500],
    [{ type: 'CURRENCY_MISMATCH', expected: 'COP', received: 'COP' }, 500],
    // The cause can be an Error (logged with its stack) or any other value (logged as is).
    [{ type: 'PERSISTENCE_ERROR', cause: new Error('secret detail') }, 500],
    [{ type: 'PERSISTENCE_ERROR', cause: 'secret detail' }, 500],
  ];

  it.each(cases)('maps %p to status %p', (error, status) => {
    const exception = toHttpException(error);

    expect(exception.getStatus()).toBe(status);
    expect(JSON.stringify(exception.getResponse())).not.toContain('secret detail');
  });
});
