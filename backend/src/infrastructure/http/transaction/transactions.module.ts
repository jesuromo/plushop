import { Module } from '@nestjs/common';
import { CreateTransactionPort } from '../../../application/ports/in/create-transaction.port';
import { CreateTransactionUseCase } from '../../../application/use-cases/create-transaction.use-case';
import { PaymentModule } from '../../payment/payment.module';
import { PersistenceModule } from '../../persistence/persistence.module';
import { SystemModule } from '../../system/system.module';
import { TransactionsController } from './transactions.controller';

@Module({
  imports: [PersistenceModule, SystemModule, PaymentModule],
  controllers: [TransactionsController],
  providers: [{ provide: CreateTransactionPort, useClass: CreateTransactionUseCase }],
})
export class TransactionsModule {}
