import axios, { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { createHash } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { cop } from '../../../test/utils/money';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { ChargeRequest } from '../../application/ports/out/payment-gateway';
import { HttpPaymentGateway } from './http-payment-gateway';

type Reply = { status: number; data?: unknown } | Error;

describe('HttpPaymentGateway', () => {
  const credentials = { publicKey: 'pub_test', privateKey: 'prv_test', integritySecret: 'secret' };
  const request: ChargeRequest = {
    reference: 'tx-1',
    amount: cop(9_800_000),
    customerEmail: 'ana@example.com',
    cardToken: 'tok_1',
    installments: 1,
  };
  const merchant = {
    data: {
      presigned_acceptance: { acceptance_token: 'acc' },
      presigned_personal_data_auth: { acceptance_token: 'pers' },
    },
  };

  /** A gateway whose HTTP layer answers with the given replies, in order, and records what it received. */
  const build = (...replies: Reply[]) => {
    const received: InternalAxiosRequestConfig[] = [];
    const adapter: AxiosAdapter = (config) => {
      received.push(config);
      const reply = replies.shift() ?? new Error('unexpected request');
      if (reply instanceof Error) return Promise.reject(reply);
      const response = { ...reply, statusText: '', headers: {}, config } as AxiosResponse;
      return reply.status < 400
        ? Promise.resolve(response)
        : Promise.reject(new axios.AxiosError('failed', 'ERR_BAD_REQUEST', config, undefined, response));
    };
    const http = axios.create({ baseURL: 'https://gateway.test/v1', adapter });
    return { received, gateway: new HttpPaymentGateway(http, credentials) };
  };

  const logged = () => jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  afterEach(() => jest.restoreAllMocks());

  describe('charge', () => {
    it('gets fresh acceptance tokens and creates the transaction with a signed request', async () => {
      const { gateway, received } = build(
        { status: 200, data: merchant },
        { status: 201, data: { data: { id: 'gw-1', status: 'PENDING' } } },
      );

      const payment = unwrap(await gateway.charge(request));

      expect(payment).toEqual({
        gatewayTransactionId: 'gw-1',
        status: 'PENDING',
        data: { data: { id: 'gw-1', status: 'PENDING' } },
      });
      const [merchantCall, chargeCall] = received;
      expect(merchantCall.url).toBe('/merchants/pub_test');
      expect(chargeCall.headers.Authorization).toBe('Bearer prv_test');
      expect(JSON.parse(chargeCall.data as string)).toEqual({
        acceptance_token: 'acc',
        accept_personal_auth: 'pers',
        amount_in_cents: 9_800_000,
        currency: 'COP',
        signature: createHash('sha256').update('tx-19800000COPsecret').digest('hex'),
        customer_email: 'ana@example.com',
        reference: 'tx-1',
        payment_method: { type: 'CARD', token: 'tok_1', installments: 1 },
      });
    });

    it('logs the parameters of the charge and the answer, never the token, the email or the signature', async () => {
      const info = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
      const { gateway } = build(
        { status: 200, data: merchant },
        {
          status: 201,
          data: { data: { id: 'gw-1', status: 'PENDING', payment_method: { token: 'tok_1' } } },
        },
      );

      unwrap(await gateway.charge(request));

      expect(info).toHaveBeenCalledTimes(1);
      const line = String(info.mock.calls[0][0]);
      expect(line).toContain('reference tx-1');
      expect(line).toContain('amount 9800000 COP');
      expect(line).toContain('id gw-1, status PENDING');
      ['tok_1', 'ana@example.com', 'prv_test', 'secret', 'acc'].forEach((secret) => {
        expect(line).not.toContain(secret);
      });
    });

    it('reports a request refused by the gateway without exposing its details', async () => {
      const { gateway } = build(
        { status: 200, data: merchant },
        { status: 422, data: { error: { type: 'INPUT_VALIDATION_ERROR', messages: { token: ['secret'] } } } },
      );

      expect(unwrapError(await gateway.charge(request))).toEqual({
        type: 'GATEWAY_REJECTED',
        reason: 'INPUT_VALIDATION_ERROR',
      });
    });

    it('logs what the gateway answered, but nothing of the request', async () => {
      const error = logged();
      const { gateway } = build(
        { status: 200, data: merchant },
        { status: 401, data: { error: { type: 'UNAUTHORIZED', reason: 'Invalid key' } } },
      );

      await gateway.charge(request);

      const [message] = error.mock.calls[0] as [string];
      expect(message).toContain('Gateway error POST /transactions: 401');
      expect(message).toContain('Invalid key');
      expect(message).not.toContain('prv_test');
      expect(message).not.toContain('tok_1');
    });

    it('reports a refusal without a known type by its HTTP status', async () => {
      const { gateway } = build({ status: 200, data: merchant }, { status: 401 });

      expect(unwrapError(await gateway.charge(request))).toEqual({
        type: 'GATEWAY_REJECTED',
        reason: 'HTTP 401',
      });
    });

    it('does not charge when the acceptance tokens cannot be read', async () => {
      const { gateway, received } = build({ status: 500 });

      expect(unwrapError(await gateway.charge(request))).toEqual({
        type: 'GATEWAY_UNAVAILABLE',
        reason: 'HTTP 500',
      });
      expect(received).toHaveLength(1);
    });
  });

  describe('findPayment', () => {
    it('logs the id and the status of the payment it reads', async () => {
      const info = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
      const { gateway } = build({ status: 200, data: { data: { id: 'gw-1', status: 'APPROVED' } } });

      unwrap(await gateway.findPayment('gw-1'));

      expect(info).toHaveBeenCalledWith('Payment read: gateway id gw-1, status APPROVED');
    });

    it.each([
      ['PENDING', 'PENDING'],
      ['APPROVED', 'APPROVED'],
      ['DECLINED', 'DECLINED'],
      ['VOIDED', 'DECLINED'],
      ['ERROR', 'ERROR'],
    ])('maps the gateway status %s to %s', async (gatewayStatus, status) => {
      const { gateway, received } = build({
        status: 200,
        data: { data: { id: 'gw-1', status: gatewayStatus } },
      });

      expect(unwrap(await gateway.findPayment('gw-1')).status).toBe(status);
      expect(received[0].url).toBe('/transactions/gw-1');
    });

    it('escapes the id it was given', async () => {
      const { gateway, received } = build({ status: 404 });

      await gateway.findPayment('../merchants');

      expect(received[0].url).toBe('/transactions/..%2Fmerchants');
    });

    it.each([
      ['an unknown status', { data: { id: 'gw-1', status: 'SOMETHING' } }],
      ['no id', { data: { status: 'APPROVED' } }],
      ['no data', {}],
    ])('fails on a response with %s', async (_name, data) => {
      const { gateway } = build({ status: 200, data });

      expect(unwrapError(await gateway.findPayment('gw-1')).type).toBe('GATEWAY_UNAVAILABLE');
    });

    it('reports network failures and unexpected errors as unavailable', async () => {
      const network = new axios.AxiosError('timeout', 'ECONNABORTED');
      const { gateway } = build(network, new Error('boom'), { status: 404 });

      expect(unwrapError(await gateway.findPayment('a'))).toEqual({
        type: 'GATEWAY_UNAVAILABLE',
        reason: 'ECONNABORTED',
      });
      expect(unwrapError(await gateway.findPayment('b')).type).toBe('GATEWAY_UNAVAILABLE');
      expect(unwrapError(await gateway.findPayment('c')).type).toBe('GATEWAY_REJECTED');
    });

    it('reports an error without code or response', async () => {
      const { gateway } = build(new axios.AxiosError('failed'));

      expect(unwrapError(await gateway.findPayment('a'))).toEqual({
        type: 'GATEWAY_UNAVAILABLE',
        reason: 'No response',
      });
    });
  });
});
