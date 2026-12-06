import { Result } from '../../shared/result';
import { CustomerError } from './customer.errors';

export interface CustomerProperties {
  id: string;
  name: string;
  email: string;
  phone: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?\d{7,15}$/;

/** Contact details of the buyer. The delivery address belongs to the Delivery, not to the customer. */
export class Customer {
  private constructor(readonly properties: Readonly<CustomerProperties>) {}

  static create(properties: CustomerProperties): Result<Customer, CustomerError> {
    const reason = validate(properties);
    return reason
      ? Result.err({ type: 'INVALID_CUSTOMER', reason })
      : Result.ok(new Customer({ ...properties, name: properties.name.trim() }));
  }
}

function validate({ id, name, email, phone }: CustomerProperties): string | undefined {
  if (!id.trim()) return 'id is required';
  if (!name.trim()) return 'name is required';
  if (name.length > 100) return 'name must have at most 100 characters';
  if (!EMAIL.test(email)) return 'email is not valid';
  if (!PHONE.test(phone)) return 'phone must have between 7 and 15 digits';
  return undefined;
}
