import { DeliveryStatus } from './delivery';

export type DeliveryError =
  | { type: 'INVALID_DELIVERY'; reason: string }
  | { type: 'DELIVERY_NOT_FOUND'; deliveryId: string }
  | { type: 'INVALID_DELIVERY_TRANSITION'; from: DeliveryStatus; to: DeliveryStatus };
