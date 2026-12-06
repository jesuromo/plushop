export type CustomerError =
  { type: 'INVALID_CUSTOMER'; reason: string } | { type: 'CUSTOMER_NOT_FOUND'; customerId: string };
