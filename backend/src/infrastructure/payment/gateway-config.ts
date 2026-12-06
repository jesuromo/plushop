import { Logger } from '@nestjs/common';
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

const logger = new Logger('GatewayConfig');

/**
 * Reads the GATEWAY_* variables, or the SSM parameter named by GATEWAY_CONFIG_PARAM (a JSON with the same
 * four fields). Variables win. It never fails: missing settings are logged by name and left empty, so the
 * gateway itself reports the error.
 */
export async function loadGatewayConfig(
  config: ConfigService,
  readParameter: (name: string) => Promise<string>,
): Promise<GatewayConfig> {
  const parameter = config.get<string>('GATEWAY_CONFIG_PARAM');
  const stored = parameter ? await readStored(parameter, readParameter) : {};

  const loaded = Object.fromEntries(
    FIELDS.map((field) => {
      const fromStored = stored[field];
      return [
        field,
        config.get<string>(ENV_NAMES[field]) || (typeof fromStored === 'string' ? fromStored : ''),
      ];
    }),
  ) as unknown as GatewayConfig;

  const missing = FIELDS.filter((field) => !loaded[field]);
  if (missing.length > 0) {
    logger.warn(
      `Payment gateway settings missing: ${missing.join(', ')}. Charges will fail until they are set.`,
    );
  }
  return loaded;
}

async function readStored(
  parameter: string,
  readParameter: (name: string) => Promise<string>,
): Promise<Record<string, unknown>> {
  let content: string;
  try {
    content = await readParameter(parameter);
  } catch (error) {
    logger.error(`The gateway parameter "${parameter}" could not be read: ${(error as Error).message}`);
    return {};
  }

  try {
    return JSON.parse(content) as Record<string, unknown>;
  } catch {
    // The content is not logged: it may hold the keys.
    logger.error(`The gateway parameter "${parameter}" is not valid JSON`);
    return {};
  }
}
