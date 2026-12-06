import { TransactionStatus } from './transaction';

export type TransactionError =
  | { type: 'INVALID_TRANSACTION'; reason: string }
  | { type: 'TRANSACTION_NOT_FOUND'; transactionId: string }
  | { type: 'TRANSACTION_ALREADY_FINALIZED'; status: TransactionStatus };
