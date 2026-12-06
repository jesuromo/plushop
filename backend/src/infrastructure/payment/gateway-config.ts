import { ConfigService } from '@nestjs/config';
import { GatewayCredentials } from './http-payment-gateway';

export interface GatewayConfig extends GatewayCredentials {
  baseUrl: string;
}

const ENV_NAMES: Record<keyof GatewayConfig, string> = {
  baseUrl: 'GATEWAY_BASE_URL',
  publicKey: 'GATEWAY_PUBLIC_KEY',
  privateKey: 'GATEWAY_PRIVATE_KEY',
  integritySecret: 'GATEWAY_INTEGRITY_SECRET',
};
const FIELDS = Object.keys(ENV_NAMES) as (keyof GatewayConfig)[];

/**
 * Local development: the four GATEWAY_* variables. Deployed: GATEWAY_CONFIG_PARAM names an encrypted
 * parameter holding the same four fields as JSON, so the keys are never in the repo, the state or the
 * function settings. Errors name the missing fields, never their values.
 */
export async function loadGatewayConfig(
  config: ConfigService,
  readParameter: (name: string) => Promise<string>,
): Promise<GatewayConfig> {
  const fromEnv = Object.fromEntries(FIELDS.map((field) => [field, config.get<string>(ENV_NAMES[field])]));
  if (FIELDS.every((field) => fromEnv[field])) {
    return fromEnv as unknown as GatewayConfig;
  }

  const parameter = config.get<string>('GATEWAY_CONFIG_PARAM');
  if (!parameter) {
    throw new Error(
      'The payment gateway is not configured: set the GATEWAY_* variables or GATEWAY_CONFIG_PARAM',
    );
  }

  let stored: Record<string, unknown>;
  try {
    stored = JSON.parse(await readParameter(parameter)) as Record<string, unknown>;
  } catch {
    throw new Error(`The gateway parameter "${parameter}" could not be read as JSON`);
  }
  const missing = FIELDS.filter((field) => typeof stored[field] !== 'string' || !stored[field]);
  if (missing.length > 0) {
    throw new Error(`The gateway parameter "${parameter}" is missing: ${missing.join(', ')}`);
  }
  return Object.fromEntries(FIELDS.map((field) => [field, stored[field]])) as unknown as GatewayConfig;
}
