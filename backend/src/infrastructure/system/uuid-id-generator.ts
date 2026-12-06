import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { IdGenerator } from '../../application/ports/out/id-generator';

@Injectable()
export class UuidIdGenerator implements IdGenerator {
  next(): string {
    return randomUUID();
  }
}
