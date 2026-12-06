import { buildCustomer } from '../../../test/utils/customer';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { Customer, CustomerProperties } from './customer';

describe('Customer', () => {
  it('creates a customer with valid data', () => {
    expect(buildCustomer().properties).toEqual({
      id: 'customer-01',
      name: 'Ana Perez',
      email: 'ana@example.com',
      phone: '+573001234567',
    });
  });

  it('trims the name', () => {
    expect(buildCustomer({ name: '  Ana Perez ' }).properties.name).toBe('Ana Perez');
  });

  it.each<[Partial<CustomerProperties>, string]>([
    [{ id: ' ' }, 'id is required'],
    [{ name: ' ' }, 'name is required'],
    [{ name: 'a'.repeat(101) }, 'name must have at most 100 characters'],
    [{ email: 'ana@' }, 'email is not valid'],
    [{ email: 'ana example@x.com' }, 'email is not valid'],
    [{ phone: '123' }, 'phone must have between 7 and 15 digits'],
    [{ phone: '300-123-4567' }, 'phone must have between 7 and 15 digits'],
  ])('rejects %p', (override, reason) => {
    const properties = { ...buildCustomer().properties, ...override };

    expect(unwrapError(Customer.create(properties))).toEqual({ type: 'INVALID_CUSTOMER', reason });
  });

  it('accepts a phone number without country code', () => {
    expect(
      unwrap(Customer.create({ ...buildCustomer().properties, phone: '3001234567' })).properties.phone,
    ).toBe('3001234567');
  });
});
