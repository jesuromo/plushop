import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { CustomerRepository } from '../../application/ports/out/customer.repository';
import { OrderRepository } from '../../application/ports/out/order.repository';
import { ProductRepository } from '../../application/ports/out/product.repository';
import { TransactionRepository } from '../../application/ports/out/transaction.repository';
import { CustomerElectroDbRepository } from './customer/customer.electrodb-repository';
import { OrderElectroDbRepository } from './order/order.electrodb-repository';
import { PersistenceModule } from './persistence.module';
import { ProductElectroDbRepository } from './product/product.electrodb-repository';
import { TransactionElectroDbRepository } from './transaction/transaction.electrodb-repository';

describe('PersistenceModule', () => {
  it('binds every repository port to its ElectroDB adapter', async () => {
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }), PersistenceModule],
    }).compile();

    expect(module.get(ProductRepository)).toBeInstanceOf(ProductElectroDbRepository);
    expect(module.get(CustomerRepository)).toBeInstanceOf(CustomerElectroDbRepository);
    expect(module.get(OrderRepository)).toBeInstanceOf(OrderElectroDbRepository);
    expect(module.get(TransactionRepository)).toBeInstanceOf(TransactionElectroDbRepository);
  });
});
