import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ProductsModule } from './infrastructure/http/product/products.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // At most 100 requests per minute for each client.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    ProductsModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
