import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FeesProvider } from '../../application/ports/out/fees-provider';
import { Fees } from '../../domain/pricing/pricing';
import { Money, MoneyError } from '../../shared/money';
import { AsyncResult } from '../../shared/async-result';

/**
 * Reads SERVICE_FEE and DELIVERY_FEE (COP, minor units). An adapter that asks another service for the fees
 * can use these values as its fallback.
 */
@Injectable()
export class EnvFeesProvider implements FeesProvider {
  constructor(private readonly config: ConfigService) {}

  current(): AsyncResult<Fees, MoneyError> {
    const amount = (name: string, fallback: number) => Number(this.config.get(name, fallback));

    const fees = Money.create(amount('SERVICE_FEE', 300_000), 'COP').andThen((serviceFee) =>
      Money.create(amount('DELIVERY_FEE', 1_000_000), 'COP').map((deliveryFee) => ({
        serviceFee,
        deliveryFee,
      })),
    );
    return AsyncResult.from(fees);
  }
}
