import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { ProductRepository } from '../../application/ports/out/product.repository';
import { PersistenceModule } from './persistence.module';
import { ProductElectroDbRepository } from './product/product.electrodb-repository';

describe('PersistenceModule', () => {
  it('binds the product repository port to the ElectroDB adapter', async () => {
    process.env.PRODUCTS_TABLE = 'products';

    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }), PersistenceModule],
    }).compile();

    expect(module.get(ProductRepository)).toBeInstanceOf(ProductElectroDbRepository);
  });
});
