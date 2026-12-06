import { cop } from '../../../test/utils/money';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { buildTransaction } from '../../../test/utils/transaction';
import { Transaction, TransactionInput } from './transaction';

describe('Transaction', () => {
  const later = new Date('2026-12-05T10:05:00Z');
  const item = (productId: string, quantity: number) => ({ productId, quantity, unitPrice: cop(8_500_000) });

  it('starts pending, without gateway data', () => {
    const { status, gatewayTransactionId, gatewayData } = buildTransaction().properties;

    expect({ status, gatewayTransactionId, gatewayData }).toEqual({ status: 'PENDING' });
  });

  it('can buy several products at once', () => {
    const items = [item('bear-01', 2), item('panda-01', 1)];

    expect(unwrap(Transaction.create({ ...buildTransaction().properties, items })).properties.items).toEqual(
      items,
    );
  });

  it('exposes the total derived from its pricing', () => {
    expect(buildTransaction().total).toEqual(cop(9_800_000));
  });

  it.each<[Partial<TransactionInput>, string]>([
    [{ reference: ' ' }, 'id, reference, customerId and deliveryId are required'],
    [{ deliveryId: '' }, 'id, reference, customerId and deliveryId are required'],
    [{ items: [] }, 'at least one item is required'],
    [{ items: [item('bear-01', 1), item(' ', 1)] }, 'every item needs a productId'],
    [{ items: [item('bear-01', 0)] }, 'every item quantity must be a positive integer'],
    [{ items: [item('bear-01', 1.5)] }, 'every item quantity must be a positive integer'],
    [{ items: [item('bear-01', 1), item('bear-01', 2)] }, 'a product can appear only once'],
  ])('rejects %p', (override, reason) => {
    const input = { ...buildTransaction().properties, ...override };

    expect(unwrapError(Transaction.create(input))).toEqual({ type: 'INVALID_TRANSACTION', reason });
  });

  it('records the gateway transaction id while pending', () => {
    const transaction = unwrap(buildTransaction().withGatewayTransactionId('gw-1', later));

    expect(transaction.properties).toMatchObject({
      status: 'PENDING',
      gatewayTransactionId: 'gw-1',
      updatedAt: later,
    });
  });

  it.each(['APPROVED', 'DECLINED', 'ERROR'] as const)(
    'finalizes as %s keeping the gateway answer',
    (status) => {
      const gatewayData = { status, status_message: 'message' };

      const transaction = unwrap(buildTransaction().finalize(status, gatewayData, later));

      expect(transaction.properties).toMatchObject({ status, gatewayData, updatedAt: later });
    },
  );

  it('does not change the original transaction', () => {
    const transaction = buildTransaction();
    unwrap(transaction.finalize('APPROVED', {}, later));

    expect(transaction.properties.status).toBe('PENDING');
  });

  it('is finalized only once', () => {
    const approved = unwrap(buildTransaction().finalize('APPROVED', {}, later));

    expect(unwrapError(approved.finalize('DECLINED', {}, later))).toEqual({
      type: 'TRANSACTION_ALREADY_FINALIZED',
      status: 'APPROVED',
    });
    expect(unwrapError(approved.withGatewayTransactionId('gw-2', later)).type).toBe(
      'TRANSACTION_ALREADY_FINALIZED',
    );
  });
});
