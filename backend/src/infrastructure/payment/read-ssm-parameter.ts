import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm';

export async function readSsmParameter(name: string): Promise<string> {
  const { Parameter } = await new SSMClient({}).send(
    new GetParameterCommand({ Name: name, WithDecryption: true }),
  );
  if (!Parameter?.Value) {
    throw new Error(`The parameter "${name}" has no value`);
  }
  return Parameter.Value;
}
