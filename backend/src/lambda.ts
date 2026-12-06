import serverlessExpress from '@codegenie/serverless-express';
import { NestFactory } from '@nestjs/core';
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2, Context } from 'aws-lambda';
import type { RequestListener } from 'node:http';
import { AppModule } from './app.module';
import { configureApp } from './infrastructure/http/configure-app';

type ApiHandler = (
  event: APIGatewayProxyEventV2,
  context: Context,
) => Promise<APIGatewayProxyStructuredResultV2>;

let cachedHandler: Promise<ApiHandler> | undefined;

async function createHandler(): Promise<ApiHandler> {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'error', 'warn'] });
  configureApp(app);
  await app.init();

  const adapter = serverlessExpress<APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2>({
    app: app.getHttpAdapter().getInstance() as RequestListener,
  });

  return (event, context) =>
    adapter(event, context, () => undefined) as Promise<APIGatewayProxyStructuredResultV2>;
}

/** Lambda entry point. The application is built once per container and reused by warm invocations. */
export const handler: ApiHandler = async (event, context) => {
  cachedHandler ??= createHandler();
  const apiHandler = await cachedHandler;
  return apiHandler(event, context);
};
