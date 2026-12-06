import { Injectable } from '@nestjs/common';
import { Clock } from '../../application/ports/out/clock';

@Injectable()
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
