import type { APIGatewayProxyEventV2, Context } from 'aws-lambda';
import { handler } from './lambda';

const apiGatewayEvent = (path: string, sourceIp = '203.0.113.7') =>
  ({
    version: '2.0',
    routeKey: '$default',
    rawPath: path,
    rawQueryString: '',
    headers: { 'content-type': 'application/json' },
    requestContext: {
      http: { method: 'GET', path, protocol: 'HTTP/1.1', sourceIp, userAgent: 'jest' },
    },
    isBase64Encoded: false,
  }) as unknown as APIGatewayProxyEventV2;

const invoke = (path: string, sourceIp?: string) => handler(apiGatewayEvent(path, sourceIp), {} as Context);

describe('Lambda handler', () => {
  beforeAll(() => {
    process.env.PRODUCTS_TABLE = 'products';
  });

  it('answers API Gateway events through the Nest application', async () => {
    const response = await invoke('/docs-json');

    expect(response.statusCode).toBe(200);
    expect(Object.keys((JSON.parse(response.body as string) as { paths: object }).paths)).toContain(
      '/products',
    );
  });

  it('applies the same HTTP configuration as the local server', async () => {
    const response = await invoke('/products/NOT_VALID!');

    expect(response.statusCode).toBe(400);
    expect(response.headers?.['x-content-type-options']).toBe('nosniff');
  });

  it('rate limits each client by its own IP address', async () => {
    const statusOf = async (sourceIp: string) => (await invoke('/products/NOT_VALID!', sourceIp)).statusCode;

    for (let request = 0; request < 100; request++) {
      await statusOf('198.51.100.1');
    }

    expect(await statusOf('198.51.100.1')).toBe(429);
    expect(await statusOf('198.51.100.2')).toBe(400);
  });
});
