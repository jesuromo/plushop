import { PaymentGatewayError } from '../../../application/ports/out/payment-gateway';
import { PersistenceError } from '../../../application/ports/out/persistence.error';
import { CustomerError } from '../../../domain/customer/customer.errors';
import { OrderError } from '../../../domain/order/order.errors';
import { PricingError } from '../../../domain/pricing/pricing';
import { TransactionError } from '../../../domain/transaction/transaction.errors';
import { ProductError } from '../../../domain/product/product.errors';
import { MoneyError } from '../../../shared/money';

/** Every failure a use case can report to the HTTP layer. */
export type ApiError =
  | ProductError
  | CustomerError
  | OrderError
  | PricingError
  | MoneyError
  | TransactionError
  | PaymentGatewayError
  | PersistenceError;
