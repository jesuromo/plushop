import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';

type Item = Record<string, unknown>;

/** A minimal DynamoDB behind the real client, so ElectroDB runs without AWS. It does not evaluate conditions. */
export class FakeDynamoDb {
  readonly client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-1' }));
  readonly items = new Map<string, Item>();
  readonly commands: unknown[] = [];

  constructor() {
    jest.spyOn(this.client, 'send').mockImplementation(((command: unknown) => this.handle(command)) as never);
  }

  /** Makes every following call fail, like an unreachable database. */
  fail(error = new Error('DynamoDB is down')): void {
    jest.spyOn(this.client, 'send').mockImplementation((() => Promise.reject(error)) as never);
  }

  /** Inputs of the Put commands received so far. */
  get puts(): PutCommand['input'][] {
    return this.commands.filter((command) => command instanceof PutCommand).map((command) => command.input);
  }

  /** Writes of the TransactWrite commands received so far. */
  get transactionWrites() {
    return this.commands
      .filter((command) => command instanceof TransactWriteCommand)
      .map((command) => command.input.TransactItems ?? []);
  }

  private handle(command: unknown): Promise<unknown> {
    this.commands.push(command);
    if (command instanceof PutCommand) {
      this.items.set(command.input.Item?.pk as string, command.input.Item as Item);
      return Promise.resolve({});
    }
    if (command instanceof TransactWriteCommand) {
      return Promise.resolve({});
    }
    if (command instanceof GetCommand) {
      return Promise.resolve({ Item: this.items.get(command.input.Key?.pk as string) });
    }
    if (command instanceof ScanCommand) {
      return Promise.resolve({ Items: [...this.items.values()] });
    }
    return Promise.reject(new Error('Unexpected command'));
  }
}
