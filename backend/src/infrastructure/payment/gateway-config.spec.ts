import { Logger } from '@nestjs/common';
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
    jest.restoreAllMocks();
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
  const logged = () => ({
    warn: jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined),
    error: jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined),
  });

  it('uses the environment variables when all of them are set', async () => {
    const { warn } = logged();

    await expect(loadGatewayConfig(configOf(env), never)).resolves.toEqual(complete);
    expect(warn).not.toHaveBeenCalled();
  });

  it('reads the parameter and lets a variable win over it', async () => {
    const read = jest.fn().mockResolvedValue(JSON.stringify({ ...complete, publicKey: 'from-parameter' }));
    const config = configOf({ GATEWAY_PUBLIC_KEY: 'pub', GATEWAY_CONFIG_PARAM: '/plushop/gateway' });

    await expect(loadGatewayConfig(config, read)).resolves.toEqual(complete);
    expect(read).toHaveBeenCalledWith('/plushop/gateway');
  });

  it('starts with empty settings and warns about the missing names when nothing is configured', async () => {
    const { warn } = logged();

    await expect(loadGatewayConfig(configOf({}), never)).resolves.toEqual({
      baseUrl: '',
      publicKey: '',
      privateKey: '',
      integritySecret: '',
    });
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('baseUrl, publicKey, privateKey, integritySecret'),
    );
  });

  it('logs and keeps going when the parameter is not valid JSON, without logging its content', async () => {
    const { error } = logged();
    const config = configOf({ GATEWAY_CONFIG_PARAM: '/p' });

    const loaded = await loadGatewayConfig(config, () => Promise.resolve('prv-super-secret'));

    expect(loaded.privateKey).toBe('');
    expect(error).toHaveBeenCalledWith('The gateway parameter "/p" is not valid JSON');
    expect(JSON.stringify(error.mock.calls)).not.toContain('prv-super-secret');
  });

  it('logs and keeps going when the parameter cannot be read', async () => {
    const { error } = logged();
    const config = configOf({ GATEWAY_CONFIG_PARAM: '/p' });

    const loaded = await loadGatewayConfig(config, () => Promise.reject(new Error('AccessDenied')));

    expect(loaded.baseUrl).toBe('');
    expect(error).toHaveBeenCalledWith('The gateway parameter "/p" could not be read: AccessDenied');
  });

  it('warns about the fields a stored parameter lacks, never about their values', async () => {
    const { warn } = logged();
    const stored = JSON.stringify({
      baseUrl: complete.baseUrl,
      privateKey: 'prv-super-secret',
      publicKey: '',
    });

    const loaded = await loadGatewayConfig(configOf({ GATEWAY_CONFIG_PARAM: '/p' }), () =>
      Promise.resolve(stored),
    );

    expect(loaded).toEqual({
      baseUrl: complete.baseUrl,
      publicKey: '',
      privateKey: 'prv-super-secret',
      integritySecret: '',
    });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('publicKey, integritySecret'));
    expect(JSON.stringify(warn.mock.calls)).not.toContain('prv-super-secret');
  });
});
