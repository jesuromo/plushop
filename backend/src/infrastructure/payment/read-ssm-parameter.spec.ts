import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm';
import { readSsmParameter } from './read-ssm-parameter';

describe('readSsmParameter', () => {
  const answer = (value: unknown) =>
    jest.spyOn(SSMClient.prototype, 'send').mockResolvedValue(value as never);

  afterEach(() => jest.restoreAllMocks());

  it('asks for the decrypted value', async () => {
    const send = answer({ Parameter: { Value: 'content' } });

    await expect(readSsmParameter('/plushop/gateway')).resolves.toBe('content');

    const command = send.mock.calls[0][0] as GetParameterCommand;
    expect(command.input).toEqual({ Name: '/plushop/gateway', WithDecryption: true });
  });

  it('fails when the parameter has no value', async () => {
    answer({});

    await expect(readSsmParameter('/plushop/gateway')).rejects.toThrow('has no value');
  });
});
