import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProductRepository } from '../../application/ports/out/product.repository';
import { createProductEntity } from './product/product.electrodb-entity';
import { ProductElectroDbRepository } from './product/product.electrodb-repository';

@Module({
  providers: [
    {
      provide: DynamoDBDocumentClient,
      useFactory: () => DynamoDBDocumentClient.from(new DynamoDBClient({})),
    },
    {
      provide: ProductElectroDbRepository,
      inject: [DynamoDBDocumentClient, ConfigService],
      useFactory: (client: DynamoDBDocumentClient, config: ConfigService) =>
        new ProductElectroDbRepository(createProductEntity(client, config.getOrThrow('PRODUCTS_TABLE'))),
    },
    { provide: ProductRepository, useExisting: ProductElectroDbRepository },
  ],
  exports: [ProductRepository, ProductElectroDbRepository],
})
export class PersistenceModule {}
