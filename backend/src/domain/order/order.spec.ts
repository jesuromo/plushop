import { buildOrder } from '../../../test/utils/order';
import { cop } from '../../../test/utils/money';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { Order, OrderInput } from './order';

describe('Order', () => {
  const later = new Date('2026-12-05T10:05:00Z');
  const item = (productId: string, quantity: number) => ({ productId, quantity, unitPrice: cop(8_500_000) });

  it('starts waiting for payment, with its delivery pending', () => {
    const { status, delivery, lastTransactionId } = buildOrder().properties;

    expect({ status, deliveryStatus: delivery.status, lastTransactionId }).toEqual({
      status: 'PENDING_PAYMENT',
      deliveryStatus: 'PENDING',
      lastTransactionId: undefined,
    });
  });

  it('can contain several products', () => {
    const items = [item('bear-01', 2), item('panda-01', 1)];

    expect(buildOrder({ items }).properties.items).toEqual(items);
  });

  it('derives its price from the items and its fees', () => {
    const { basePrice, serviceFee, deliveryFee, total } = buildOrder({
      items: [item('bear-01', 2), item('panda-01', 1)],
    }).pricing;

    expect({ basePrice, serviceFee, deliveryFee, total }).toEqual({
      basePrice: cop(25_500_000),
      serviceFee: cop(300_000),
      deliveryFee: cop(1_000_000),
      total: cop(26_800_000),
    });
  });

  it('keeps its price after a payment attempt', () => {
    const order = buildOrder();

    expect(unwrap(order.startPayment('tx-1', later)).pricing).toBe(order.pricing);
  });

  it.each<[Partial<OrderInput>, string]>([
    [{ id: ' ' }, 'id and customerId are required'],
    [{ customerId: '' }, 'id and customerId are required'],
    [{ items: [] }, 'at least one item is required'],
    [{ items: [item('bear-01', 1), item(' ', 1)] }, 'every item needs a productId'],
    [{ items: [item('bear-01', 0)] }, 'every item quantity must be a positive integer'],
    [{ items: [item('bear-01', 1.5)] }, 'every item quantity must be a positive integer'],
    [{ items: [item('bear-01', 1), item('bear-01', 2)] }, 'a product can appear only once'],
    [{ delivery: { address: ' ', city: 'Bogota' } }, 'address is required'],
    [{ delivery: { address: 'Calle 1', city: '' } }, 'city is required'],
    [
      { delivery: { address: 'Calle 1', city: 'Bogota', notes: 'a'.repeat(201) } },
      'notes must have at most 200 characters',
    ],
  ])('rejects %p', (override, reason) => {
    const input = { ...buildOrder().properties, ...override };

    expect(unwrapError(Order.create(input))).toEqual({ type: 'INVALID_ORDER', reason });
  });

  describe('payment attempts', () => {
    it('reserves the order for one attempt', () => {
      const order = unwrap(buildOrder().startPayment('tx-1', later));

      expect(order.properties).toMatchObject({
        status: 'PAYMENT_IN_PROGRESS',
        lastTransactionId: 'tx-1',
        updatedAt: later,
      });
    });

    it('does not change the original order', () => {
      const order = buildOrder();
      unwrap(order.startPayment('tx-1', later));

      expect(order.properties.status).toBe('PENDING_PAYMENT');
      expect(order.properties.lastTransactionId).toBeUndefined();
    });

    it('rejects a second attempt while one is in progress', () => {
      const order = unwrap(buildOrder().startPayment('tx-1', later));

      expect(unwrapError(order.startPayment('tx-2', later))).toEqual({ type: 'PAYMENT_IN_PROGRESS' });
    });

    it('allows a new attempt after the previous one was released', () => {
      const released = unwrap(unwrap(buildOrder().startPayment('tx-1', later)).releasePayment('tx-1', later));

      expect(released.properties).toMatchObject({ status: 'PENDING_PAYMENT', lastTransactionId: 'tx-1' });
      expect(unwrap(released.startPayment('tx-2', later)).properties).toMatchObject({
        status: 'PAYMENT_IN_PROGRESS',
        lastTransactionId: 'tx-2',
      });
    });

    it('is paid when the attempt is approved, which assigns its delivery', () => {
      const paid = unwrap(unwrap(buildOrder().startPayment('tx-1', later)).markPaid('tx-1', later));

      expect(paid.properties).toMatchObject({
        status: 'PAID',
        lastTransactionId: 'tx-1',
        delivery: { status: 'ASSIGNED' },
      });
    });

    it('rejects any attempt once it is paid', () => {
      const paid = unwrap(unwrap(buildOrder().startPayment('tx-1', later)).markPaid('tx-1', later));

      expect(unwrapError(paid.startPayment('tx-2', later))).toEqual({
        type: 'ORDER_NOT_PAYABLE',
        status: 'PAID',
      });
    });

    it('only accepts the outcome of the attempt in progress', () => {
      const order = unwrap(buildOrder().startPayment('tx-1', later));

      expect(unwrapError(order.markPaid('tx-2', later))).toEqual({
        type: 'UNKNOWN_PAYMENT',
        transactionId: 'tx-2',
      });
      expect(unwrapError(order.releasePayment('tx-2', later)).type).toBe('UNKNOWN_PAYMENT');
      expect(unwrapError(buildOrder().markPaid('tx-1', later)).type).toBe('UNKNOWN_PAYMENT');
    });
  });
});
