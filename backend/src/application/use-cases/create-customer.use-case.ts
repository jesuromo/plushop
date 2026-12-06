import { Injectable } from '@nestjs/common';
import { Customer } from '../../domain/customer/customer';
import { CustomerError } from '../../domain/customer/customer.errors';
import { AsyncResult } from '../../shared/async-result';
import { CreateCustomerInput, CreateCustomerPort } from '../ports/in/create-customer.port';
import { CustomerRepository } from '../ports/out/customer.repository';
import { IdGenerator } from '../ports/out/id-generator';
import { PersistenceError } from '../ports/out/persistence.error';

@Injectable()
export class CreateCustomerUseCase implements CreateCustomerPort {
  constructor(
    private readonly customerRepository: CustomerRepository,
    private readonly idGenerator: IdGenerator,
  ) {}

  execute(input: CreateCustomerInput): AsyncResult<Customer, CustomerError | PersistenceError> {
    return AsyncResult.from(Customer.create({ id: this.idGenerator.next(), ...input })).andThen((customer) =>
      this.customerRepository.create(customer),
    );
  }
}
