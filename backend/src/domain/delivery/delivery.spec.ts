import { buildDelivery } from '../../../test/utils/delivery';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { Delivery, DeliveryInput } from './delivery';

describe('Delivery', () => {
  it('starts pending', () => {
    expect(buildDelivery().properties.status).toBe('PENDING');
  });

  it.each<[Partial<DeliveryInput>, string]>([
    [{ id: ' ' }, 'id and transactionId are required'],
    [{ transactionId: '' }, 'id and transactionId are required'],
    [{ address: ' ' }, 'address is required'],
    [{ city: '' }, 'city is required'],
    [{ notes: 'a'.repeat(201) }, 'notes must have at most 200 characters'],
  ])('rejects %p', (override, reason) => {
    const input = { ...buildDelivery().properties, ...override };

    expect(unwrapError(Delivery.create(input))).toEqual({ type: 'INVALID_DELIVERY', reason });
  });

  it('is assigned once the payment is approved', () => {
    expect(unwrap(buildDelivery().assign()).properties.status).toBe('ASSIGNED');
  });

  it('is cancelled when the payment is not approved', () => {
    expect(unwrap(buildDelivery().cancel()).properties.status).toBe('CANCELLED');
  });

  it('does not change the original delivery', () => {
    const delivery = buildDelivery();
    unwrap(delivery.assign());

    expect(delivery.properties.status).toBe('PENDING');
  });

  it('only leaves the pending status once', () => {
    const assigned = unwrap(buildDelivery().assign());

    expect(unwrapError(assigned.cancel())).toEqual({
      type: 'INVALID_DELIVERY_TRANSITION',
      from: 'ASSIGNED',
      to: 'CANCELLED',
    });
    expect(unwrapError(assigned.assign()).type).toBe('INVALID_DELIVERY_TRANSITION');
  });
});
