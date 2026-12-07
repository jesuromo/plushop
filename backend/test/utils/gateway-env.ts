/**
 * `test/setup-env.ts` defines fake gateway settings and ConfigService also reads process.env, so the tests of
 * the gateway configuration remove them first and restore them afterwards.
 */
export function withoutGatewayEnv(): void {
  const saved = { ...process.env };
  beforeEach(() => {
    Object.keys(process.env)
      .filter((name) => name.startsWith('GATEWAY_'))
      .forEach((name) => delete process.env[name]);
  });
  afterEach(() => {
    process.env = { ...saved };
  });
}
