import { Module } from '@nestjs/common';
import { OrdersModule } from '../order/orders.module';
import { DeliveriesController } from './deliveries.controller';

@Module({
  imports: [OrdersModule],
  controllers: [DeliveriesController],
})
export class DeliveriesModule {}
