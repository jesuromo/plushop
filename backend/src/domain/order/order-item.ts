import { Money } from '../../shared/money';

/** A product bought in an order, with the unit price it had at that moment. */
export interface OrderItem {
  productId: string;
  quantity: number;
  unitPrice: Money;
}
