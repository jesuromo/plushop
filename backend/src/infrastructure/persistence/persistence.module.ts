import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CustomerRepository } from '../../application/ports/out/customer.repository';
import { OrderPayments } from '../../application/ports/out/order-payments';
import { OrderRepository } from '../../application/ports/out/order.repository';
import { ProductRepository } from '../../application/ports/out/product.repository';
import { TransactionRepository } from '../../application/ports/out/transaction.repository';
import { createCustomerEntity } from './customer/customer.electrodb-entity';
import { CustomerElectroDbRepository } from './customer/customer.electrodb-repository';
import { createOrderEntity } from './order/order.electrodb-entity';
import { OrderElectroDbRepository } from './order/order.electrodb-repository';
import { OrderPaymentsElectroDbRepository } from './order-payments/order-payments.electrodb-repository';
import { createProductEntity } from './product/product.electrodb-entity';
import { ProductElectroDbRepository } from './product/product.electrodb-repository';
import { createTransactionEntity } from './transaction/transaction.electrodb-entity';
import { TransactionElectroDbRepository } from './transaction/transaction.electrodb-repository';

const inject = [DynamoDBDocumentClient, ConfigService];

@Module({
  providers: [
    {
      provide: DynamoDBDocumentClient,
      useFactory: () => DynamoDBDocumentClient.from(new DynamoDBClient({})),
    },
    {
      provide: ProductElectroDbRepository,
      inject,
      useFactory: (client: DynamoDBDocumentClient, config: ConfigService) =>
        new ProductElectroDbRepository(createProductEntity(client, config.getOrThrow('PRODUCTS_TABLE'))),
    },
    { provide: ProductRepository, useExisting: ProductElectroDbRepository },
    {
      provide: CustomerRepository,
      inject,
      useFactory: (client: DynamoDBDocumentClient, config: ConfigService) =>
        new CustomerElectroDbRepository(createCustomerEntity(client, config.getOrThrow('CUSTOMERS_TABLE'))),
    },
    {
      provide: OrderRepository,
      inject,
      useFactory: (client: DynamoDBDocumentClient, config: ConfigService) =>
        new OrderElectroDbRepository(createOrderEntity(client, config.getOrThrow('ORDERS_TABLE'))),
    },
    {
      provide: OrderPayments,
      inject,
      useFactory: (client: DynamoDBDocumentClient, config: ConfigService) =>
        new OrderPaymentsElectroDbRepository(client, {
          orders: createOrderEntity(client, config.getOrThrow('ORDERS_TABLE')),
          transactions: createTransactionEntity(client, config.getOrThrow('TRANSACTIONS_TABLE')),
          products: createProductEntity(client, config.getOrThrow('PRODUCTS_TABLE')),
        }),
    },
    {
      provide: TransactionRepository,
      inject,
      useFactory: (client: DynamoDBDocumentClient, config: ConfigService) =>
        new TransactionElectroDbRepository(
          createTransactionEntity(client, config.getOrThrow('TRANSACTIONS_TABLE')),
        ),
    },
  ],
  exports: [
    ProductRepository,
    ProductElectroDbRepository,
    CustomerRepository,
    OrderRepository,
    OrderPayments,
    TransactionRepository,
  ],
})
export class PersistenceModule {}
