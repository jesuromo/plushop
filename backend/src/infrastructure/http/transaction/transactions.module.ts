import { Module } from '@nestjs/common';
import { CreateTransactionPort } from '../../../application/ports/in/create-transaction.port';
import { GetTransactionPort } from '../../../application/ports/in/get-transaction.port';
import { CreateTransactionUseCase } from '../../../application/use-cases/create-transaction.use-case';
import { GetTransactionUseCase } from '../../../application/use-cases/get-transaction.use-case';
import { PaymentModule } from '../../payment/payment.module';
import { PersistenceModule } from '../../persistence/persistence.module';
import { SystemModule } from '../../system/system.module';
import { TransactionsController } from './transactions.controller';

@Module({
  imports: [PersistenceModule, SystemModule, PaymentModule],
  controllers: [TransactionsController],
  providers: [
    { provide: CreateTransactionPort, useClass: CreateTransactionUseCase },
    { provide: GetTransactionPort, useClass: GetTransactionUseCase },
  ],
})
export class TransactionsModule {}
