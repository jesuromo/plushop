import { PersistenceError } from '../../src/application/ports/out/persistence.error';
import { CustomerRepository } from '../../src/application/ports/out/customer.repository';
import { Customer } from '../../src/domain/customer/customer';
import { AsyncResult } from '../../src/shared/async-result';
import { Result } from '../../src/shared/result';

export class CustomerInMemoryRepository implements CustomerRepository {
  readonly customers = new Map<string, Customer>();

  constructor(customers: Customer[] = []) {
    customers.forEach((customer) => this.customers.set(customer.properties.id, customer));
  }

  create(customer: Customer): AsyncResult<Customer, PersistenceError> {
    this.customers.set(customer.properties.id, customer);
    return AsyncResult.from(Result.ok(customer));
  }

  findById(customerId: string): AsyncResult<Customer | null, PersistenceError> {
    return AsyncResult.from(Result.ok(this.customers.get(customerId) ?? null));
  }
}
