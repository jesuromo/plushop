import { Module } from '@nestjs/common';
import { CreateCustomerPort } from '../../../application/ports/in/create-customer.port';
import { CreateCustomerUseCase } from '../../../application/use-cases/create-customer.use-case';
import { PersistenceModule } from '../../persistence/persistence.module';
import { SystemModule } from '../../system/system.module';
import { CustomersController } from './customers.controller';

@Module({
  imports: [PersistenceModule, SystemModule],
  controllers: [CustomersController],
  providers: [{ provide: CreateCustomerPort, useClass: CreateCustomerUseCase }],
})
export class CustomersModule {}
