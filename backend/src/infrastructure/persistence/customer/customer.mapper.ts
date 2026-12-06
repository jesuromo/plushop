import { EntityItem } from 'electrodb';
import { Customer } from '../../../domain/customer/customer';
import { CustomerError } from '../../../domain/customer/customer.errors';
import { Result } from '../../../shared/result';
import { CustomerEntity } from './customer.electrodb-entity';

export type CustomerItem = EntityItem<CustomerEntity>;

export function toDomain(item: CustomerItem): Result<Customer, CustomerError> {
  return Customer.create({ id: item.customerId, name: item.name, email: item.email, phone: item.phone });
}

export function toItem(customer: Customer): CustomerItem {
  const { id, name, email, phone } = customer.properties;
  return { customerId: id, name, email, phone };
}
