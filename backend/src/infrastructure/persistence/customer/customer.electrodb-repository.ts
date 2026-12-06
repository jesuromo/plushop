import { CustomerRepository } from '../../../application/ports/out/customer.repository';
import { PersistenceError } from '../../../application/ports/out/persistence.error';
import { Customer } from '../../../domain/customer/customer';
import { AsyncResult } from '../../../shared/async-result';
import { Result } from '../../../shared/result';
import { asPersistenceResult, toPersistenceError } from '../to-persistence-error';
import { CustomerEntity } from './customer.electrodb-entity';
import { toDomain, toItem } from './customer.mapper';

export class CustomerElectroDbRepository implements CustomerRepository {
  constructor(private readonly entity: CustomerEntity) {}

  create(customer: Customer): AsyncResult<Customer, PersistenceError> {
    return AsyncResult.fromPromise(this.entity.create(toItem(customer)).go(), toPersistenceError).map(
      () => customer,
    );
  }

  findById(customerId: string): AsyncResult<Customer | null, PersistenceError> {
    return AsyncResult.fromPromise(this.entity.get({ customerId }).go(), toPersistenceError).andThen(
      ({ data }): Result<Customer | null, PersistenceError> =>
        data ? asPersistenceResult(toDomain(data)) : Result.ok(null),
    );
  }
}
