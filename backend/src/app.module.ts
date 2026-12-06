import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { CustomersModule } from './infrastructure/http/customer/customers.module';
import { DeliveriesModule } from './infrastructure/http/delivery/deliveries.module';
import { OrdersModule } from './infrastructure/http/order/orders.module';
import { TransactionsModule } from './infrastructure/http/transaction/transactions.module';
import { ProductsModule } from './infrastructure/http/product/products.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // At most 100 requests per minute for each client.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    ProductsModule,
    CustomersModule,
    OrdersModule,
    DeliveriesModule,
    TransactionsModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
