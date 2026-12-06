import { OrderStatus } from './order';

export type OrderError =
  | { type: 'INVALID_ORDER'; reason: string }
  | { type: 'ORDER_NOT_FOUND'; orderId: string }
  | { type: 'ORDER_NOT_PAYABLE'; status: OrderStatus }
  | { type: 'PAYMENT_IN_PROGRESS' }
  | { type: 'STOCK_UNAVAILABLE'; productId: string }
  | { type: 'UNKNOWN_PAYMENT'; transactionId: string }
  | { type: 'ORDER_STATE_CHANGED' };
