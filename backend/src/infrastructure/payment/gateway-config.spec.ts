import { ConfigService } from '@nestjs/config';
import { loadGatewayConfig } from './gateway-config';

describe('loadGatewayConfig', () => {
  const saved = { ...process.env };
  beforeEach(() => {
    // The test setup defines fake gateway settings; these tests need to start without them.
    Object.keys(process.env)
      .filter((name) => name.startsWith('GATEWAY_'))
      .forEach((name) => delete process.env[name]);
  });
  afterEach(() => {
    process.env = { ...saved };
  });

  const complete = {
    baseUrl: 'https://gateway.test/v1',
    publicKey: 'pub',
    privateKey: 'prv',
    integritySecret: 'sec',
  };
  const env = {
    GATEWAY_BASE_URL: complete.baseUrl,
    GATEWAY_PUBLIC_KEY: 'pub',
    GATEWAY_PRIVATE_KEY: 'prv',
    GATEWAY_INTEGRITY_SECRET: 'sec',
  };
  const configOf = (values: Record<string, string>) => new ConfigService(values);
  const never = () => Promise.reject(new Error('the parameter must not be read'));

  it('uses the environment variables when all of them are set', async () => {
    await expect(loadGatewayConfig(configOf(env), never)).resolves.toEqual(complete);
  });

  it('reads the parameter when the variables are incomplete', async () => {
    const read = jest.fn().mockResolvedValue(JSON.stringify({ ...complete, extra: 'ignored' }));
    const config = configOf({ GATEWAY_PUBLIC_KEY: 'pub', GATEWAY_CONFIG_PARAM: '/plushop/gateway' });

    await expect(loadGatewayConfig(config, read)).resolves.toEqual(complete);
    expect(read).toHaveBeenCalledWith('/plushop/gateway');
  });

  it('fails when nothing is configured', async () => {
    await expect(loadGatewayConfig(configOf({}), never)).rejects.toThrow('not configured');
  });

  it('fails without exposing the content when the parameter is not valid JSON', async () => {
    const config = configOf({ GATEWAY_CONFIG_PARAM: '/p' });

    const error = await loadGatewayConfig(config, () => Promise.resolve('prv-super-secret')).catch(
      (e: Error) => e,
    );

    expect((error as Error).message).toBe('The gateway parameter "/p" could not be read as JSON');
  });

  it('fails when the parameter cannot be read', async () => {
    const config = configOf({ GATEWAY_CONFIG_PARAM: '/p' });

    await expect(loadGatewayConfig(config, () => Promise.reject(new Error('denied')))).rejects.toThrow(
      'could not be read',
    );
  });

  it('names the missing fields, never their values', async () => {
    const stored = JSON.stringify({
      baseUrl: complete.baseUrl,
      privateKey: 'prv-super-secret',
      publicKey: '',
    });

    const error = await loadGatewayConfig(configOf({ GATEWAY_CONFIG_PARAM: '/p' }), () =>
      Promise.resolve(stored),
    ).catch((e: Error) => e);

    expect((error as Error).message).toBe(
      'The gateway parameter "/p" is missing: publicKey, integritySecret',
    );
  });
});
