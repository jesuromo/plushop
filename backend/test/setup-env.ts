import { Logger } from '@nestjs/common';

// The tests of the error paths log on purpose: keep the output clean.
Logger.overrideLogger(false);

// Fake gateway settings, so no test can reach the real gateway even if backend/.env has the real ones.
process.env.GATEWAY_BASE_URL = 'https://gateway.invalid/v1';
process.env.GATEWAY_PUBLIC_KEY = 'pub_fake';
process.env.GATEWAY_PRIVATE_KEY = 'prv_fake';
process.env.GATEWAY_INTEGRITY_SECRET = 'secret_fake';

// Names of the DynamoDB tables for tests. They are never reached: DynamoDB is faked.
process.env.PRODUCTS_TABLE = 'products';
process.env.CUSTOMERS_TABLE = 'customers';
process.env.ORDERS_TABLE = 'orders';
process.env.TRANSACTIONS_TABLE = 'transactions';
