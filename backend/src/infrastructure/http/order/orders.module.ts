import { Module } from '@nestjs/common';
import { CreateOrderPort } from '../../../application/ports/in/create-order.port';
import { GetOrderPort } from '../../../application/ports/in/get-order.port';
import { CreateOrderUseCase } from '../../../application/use-cases/create-order.use-case';
import { GetOrderUseCase } from '../../../application/use-cases/get-order.use-case';
import { PersistenceModule } from '../../persistence/persistence.module';
import { SystemModule } from '../../system/system.module';
import { OrdersController } from './orders.controller';

@Module({
  imports: [PersistenceModule, SystemModule],
  controllers: [OrdersController],
  providers: [
    { provide: CreateOrderPort, useClass: CreateOrderUseCase },
    { provide: GetOrderPort, useClass: GetOrderUseCase },
  ],
  exports: [GetOrderPort],
})
export class OrdersModule {}
