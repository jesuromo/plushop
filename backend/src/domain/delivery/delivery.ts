import { Result } from '../../shared/result';
import { DeliveryError } from './delivery.errors';

/** PENDING until the payment is decided, then ASSIGNED (approved) or CANCELLED (not approved). */
export type DeliveryStatus = 'PENDING' | 'ASSIGNED' | 'CANCELLED';

export interface DeliveryProperties {
  id: string;
  transactionId: string;
  address: string;
  city: string;
  notes?: string;
  status: DeliveryStatus;
}

export type DeliveryInput = Omit<DeliveryProperties, 'status'> & { status?: DeliveryStatus };

/**
 * Where a purchase has to be sent. One per transaction, so every order keeps its own address.
 * What is sent and to whom is read from the transaction, so it is not repeated here.
 */
export class Delivery {
  private constructor(readonly properties: Readonly<DeliveryProperties>) {}

  static create(input: DeliveryInput): Result<Delivery, DeliveryError> {
    const reason = validate(input);
    return reason
      ? Result.err({ type: 'INVALID_DELIVERY', reason })
      : Result.ok(new Delivery({ ...input, status: input.status ?? 'PENDING' }));
  }

  assign(): Result<Delivery, DeliveryError> {
    return this.transitionTo('ASSIGNED');
  }

  cancel(): Result<Delivery, DeliveryError> {
    return this.transitionTo('CANCELLED');
  }

  private transitionTo(status: DeliveryStatus): Result<Delivery, DeliveryError> {
    const { status: from } = this.properties;
    return from === 'PENDING'
      ? Result.ok(new Delivery({ ...this.properties, status }))
      : Result.err({ type: 'INVALID_DELIVERY_TRANSITION', from, to: status });
  }
}

function validate(input: DeliveryInput): string | undefined {
  const { id, transactionId, address, city, notes } = input;
  if (!id.trim() || !transactionId.trim()) return 'id and transactionId are required';
  if (!address.trim()) return 'address is required';
  if (!city.trim()) return 'city is required';
  if (notes !== undefined && notes.length > 200) return 'notes must have at most 200 characters';
  return undefined;
}
