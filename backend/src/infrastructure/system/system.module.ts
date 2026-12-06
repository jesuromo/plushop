import { Module } from '@nestjs/common';
import { Clock } from '../../application/ports/out/clock';
import { FeesProvider } from '../../application/ports/out/fees-provider';
import { IdGenerator } from '../../application/ports/out/id-generator';
import { EnvFeesProvider } from './env-fees-provider';
import { SystemClock } from './system-clock';
import { UuidIdGenerator } from './uuid-id-generator';

@Module({
  providers: [
    { provide: IdGenerator, useClass: UuidIdGenerator },
    { provide: Clock, useClass: SystemClock },
    { provide: FeesProvider, useClass: EnvFeesProvider },
  ],
  exports: [IdGenerator, Clock, FeesProvider],
})
export class SystemModule {}
