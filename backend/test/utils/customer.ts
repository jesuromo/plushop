import { Customer, CustomerProperties } from '../../src/domain/customer/customer';
import { unwrap } from './result';

export const buildCustomer = (overrides: Partial<CustomerProperties> = {}): Customer =>
  unwrap(
    Customer.create({
      id: 'customer-01',
      name: 'Ana Perez',
      email: 'ana@example.com',
      phone: '+573001234567',
      ...overrides,
    }),
  );
