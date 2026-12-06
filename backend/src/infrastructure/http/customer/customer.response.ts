import { ApiProperty } from '@nestjs/swagger';
import { Customer } from '../../../domain/customer/customer';

export class CustomerResponse {
  @ApiProperty({ example: '3f6c0f1e-8f4e-4b0e-9a57-6f1f4d2b7c11' })
  id: string;

  @ApiProperty({ example: 'Ana Perez' })
  name: string;

  @ApiProperty({ example: 'ana@example.com' })
  email: string;

  @ApiProperty({ example: '3001234567' })
  phone: string;

  static from(customer: Customer): CustomerResponse {
    const { id, name, email, phone } = customer.properties;
    return { id, name, email, phone };
  }
}
