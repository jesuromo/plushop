import { Customer } from '../../../domain/customer/customer';
import { AsyncResult } from '../../../shared/async-result';
import { PersistenceError } from './persistence.error';

export abstract class CustomerRepository {
  abstract create(customer: Customer): AsyncResult<Customer, PersistenceError>;
  abstract findById(customerId: string): AsyncResult<Customer | null, PersistenceError>;
}
