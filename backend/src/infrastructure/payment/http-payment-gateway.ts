import { Logger } from '@nestjs/common';
import { AxiosInstance, isAxiosError } from 'axios';
import { createHash } from 'node:crypto';
import {
  ChargeRequest,
  GatewayPayment,
  PaymentGateway,
  PaymentGatewayError,
} from '../../application/ports/out/payment-gateway';
import { TransactionStatus } from '../../domain/transaction/transaction';
import { AsyncResult } from '../../shared/async-result';
import { Result } from '../../shared/result';

export interface GatewayCredentials {
  publicKey: string;
  privateKey: string;
  /** Signs each charge so the gateway can tell the amount was not changed on the way. */
  integritySecret: string;
}

const logger = new Logger('PaymentGateway');
const MAX_LOGGED_BODY = 1000;

const STATUSES: Record<string, TransactionStatus> = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  DECLINED: 'DECLINED',
  VOIDED: 'DECLINED',
  ERROR: 'ERROR',
};

interface GatewayResponse {
  data?: { id?: unknown; status?: unknown };
  error?: { type?: unknown };
}

interface Acceptance {
  data: {
    presigned_acceptance: { acceptance_token: string };
    presigned_personal_data_auth: { acceptance_token: string };
  };
}

/** Talks to the payment gateway over HTTP */
export class HttpPaymentGateway implements PaymentGateway {
  constructor(
    private readonly http: AxiosInstance,
    private readonly credentials: GatewayCredentials,
  ) {}

  charge(request: ChargeRequest): AsyncResult<GatewayPayment, PaymentGatewayError> {
    return this.acceptanceTokens().andThen(({ acceptance, personalData }) =>
      this.call<GatewayResponse>(() =>
        this.http.post<GatewayResponse>(
          '/transactions',
          {
            acceptance_token: acceptance,
            accept_personal_auth: personalData,
            amount_in_cents: request.amount.amountInCents,
            currency: request.amount.currency,
            signature: this.sign(request),
            customer_email: request.customerEmail,
            reference: request.reference,
            payment_method: { type: 'CARD', token: request.cardToken, installments: request.installments },
          },
          { headers: { Authorization: `Bearer ${this.credentials.privateKey}` } },
        ),
      )
        .andThen(toPayment)
        .map((payment) => {
          // Only what is needed to follow a payment: never the token, the email or the signature.
          logger.log(
            `Charge sent: reference ${request.reference}, amount ${request.amount.amountInCents} ${request.amount.currency}, ` +
              `installments ${request.installments}. Gateway answered: id ${payment.gatewayTransactionId}, status ${payment.status}`,
          );
          return payment;
        }),
    );
  }

  findPayment(gatewayTransactionId: string): AsyncResult<GatewayPayment, PaymentGatewayError> {
    return this.call<GatewayResponse>(() =>
      this.http.get<GatewayResponse>(`/transactions/${encodeURIComponent(gatewayTransactionId)}`),
    )
      .andThen(toPayment)
      .map((payment) => {
        logger.log(`Payment read: gateway id ${gatewayTransactionId}, status ${payment.status}`);
        return payment;
      });
  }

  /** The terms the buyer accepts. Each token can be used once, so they are requested for every charge. */
  private acceptanceTokens(): AsyncResult<{ acceptance: string; personalData: string }, PaymentGatewayError> {
    return this.call<Acceptance>(() =>
      this.http.get<Acceptance>(`/merchants/${this.credentials.publicKey}`),
    ).map(({ data }) => ({
      acceptance: data.presigned_acceptance.acceptance_token,
      personalData: data.presigned_personal_data_auth.acceptance_token,
    }));
  }

  private sign({ reference, amount }: ChargeRequest): string {
    return createHash('sha256')
      .update(`${reference}${amount.amountInCents}${amount.currency}${this.credentials.integritySecret}`)
      .digest('hex');
  }

  private call<T>(request: () => Promise<{ data: T }>): AsyncResult<T, PaymentGatewayError> {
    return AsyncResult.fromPromise(
      request().then((response) => response.data),
      toGatewayError,
    );
  }
}

function toPayment(body: GatewayResponse): Result<GatewayPayment, PaymentGatewayError> {
  const { id, status } = body.data ?? {};
  const mapped = typeof status === 'string' ? STATUSES[status] : undefined;
  return typeof id === 'string' && mapped
    ? Result.ok({ gatewayTransactionId: id, status: mapped, data: body as Record<string, unknown> })
    : Result.err({ type: 'GATEWAY_UNAVAILABLE', reason: 'Unexpected response from the gateway' });
}

/**
 * The answer of the gateway is logged, so a wrong key or a bad request can be diagnosed. Nothing of the
 * request is: an axios error carries its headers, which include the private key.
 */
function toGatewayError(cause: unknown): PaymentGatewayError {
  if (!isAxiosError<GatewayResponse>(cause)) {
    logger.error('Unexpected failure calling the gateway');
    return { type: 'GATEWAY_UNAVAILABLE', reason: 'Unexpected failure calling the gateway' };
  }
  const status = cause.response?.status;
  const body = JSON.stringify(cause.response?.data ?? null).slice(0, MAX_LOGGED_BODY);
  logger.error(
    `Gateway error ${cause.config?.method?.toUpperCase()} ${cause.config?.url}: ${status ?? cause.code} ${body}`,
  );
  if (status !== undefined && status >= 400 && status < 500) {
    const type = cause.response?.data?.error?.type;
    return { type: 'GATEWAY_REJECTED', reason: typeof type === 'string' ? type : `HTTP ${status}` };
  }
  return { type: 'GATEWAY_UNAVAILABLE', reason: status ? `HTTP ${status}` : (cause.code ?? 'No response') };
}
