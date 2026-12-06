import { Customer } from '../../../domain/customer/customer';
import { CustomerError } from '../../../domain/customer/customer.errors';
import { AsyncResult } from '../../../shared/async-result';
import { PersistenceError } from '../out/persistence.error';

export interface CreateCustomerInput {
  name: string;
  email: string;
  phone: string;
}

export abstract class CreateCustomerPort {
  abstract execute(input: CreateCustomerInput): AsyncResult<Customer, CustomerError | PersistenceError>;
}
