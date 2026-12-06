import { Money } from '../../shared/money';

/** A product bought in a transaction, with the unit price it had at that moment. */
export interface TransactionItem {
  productId: string;
  quantity: number;
  unitPrice: Money;
}
