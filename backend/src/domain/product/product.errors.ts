export type ProductError =
  | { type: 'INVALID_PRODUCT'; reason: string }
  | { type: 'PRODUCT_NOT_FOUND'; productId: string }
  | { type: 'INVALID_QUANTITY'; quantity: number }
  | { type: 'INSUFFICIENT_STOCK'; productId: string; requested: number; available: number };
