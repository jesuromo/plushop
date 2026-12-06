import { Fees } from '../../../domain/pricing/pricing';
import { MoneyError } from '../../../shared/money';
import { AsyncResult } from '../../../shared/async-result';

/** The fees charged on every order. Async so an adapter can fetch them from another service. */
export abstract class FeesProvider {
  abstract current(): AsyncResult<Fees, MoneyError>;
}
