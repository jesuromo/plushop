import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class CreateCustomerRequest {
  @ApiProperty({ example: 'Ana Perez' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'ana@example.com' })
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty({ example: '3001234567', description: '7 to 15 digits, with an optional leading +' })
  @Matches(/^\+?\d{7,15}$/, { message: 'phone must have between 7 and 15 digits' })
  phone: string;
}
