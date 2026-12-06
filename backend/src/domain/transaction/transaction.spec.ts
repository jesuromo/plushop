import { cop } from '../../../test/utils/money';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { buildTransaction } from '../../../test/utils/transaction';
import { Transaction, TransactionInput } from './transaction';

describe('Transaction', () => {
  const later = new Date('2026-12-05T10:05:00Z');

  it('starts pending, without gateway data', () => {
    const { status, gatewayTransactionId, gatewayData, amount } = buildTransaction().properties;

    expect({ status, gatewayTransactionId, gatewayData, amount }).toEqual({
      status: 'PENDING',
      amount: cop(9_800_000),
    });
  });

  it.each<[Partial<TransactionInput>]>([[{ id: ' ' }], [{ orderId: '' }]])('rejects %p', (override) => {
    const input = { ...buildTransaction().properties, ...override };

    expect(unwrapError(Transaction.create(input))).toEqual({
      type: 'INVALID_TRANSACTION',
      reason: 'id and orderId are required',
    });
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
