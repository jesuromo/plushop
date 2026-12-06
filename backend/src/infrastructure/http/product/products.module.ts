import { Module } from '@nestjs/common';
import { GetProductPort } from '../../../application/ports/in/get-product.port';
import { ListProductsPort } from '../../../application/ports/in/list-products.port';
import { GetProductUseCase } from '../../../application/use-cases/get-product.use-case';
import { ListProductsUseCase } from '../../../application/use-cases/list-products.use-case';
import { PersistenceModule } from '../../persistence/persistence.module';
import { ProductsController } from './products.controller';

@Module({
  imports: [PersistenceModule],
  controllers: [ProductsController],
  providers: [
    { provide: ListProductsPort, useClass: ListProductsUseCase },
    { provide: GetProductPort, useClass: GetProductUseCase },
  ],
})
export class ProductsModule {}
