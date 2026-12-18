// Reads server/.env.test and refuses any database that isn't a *_test database,
// so the test suite can never empty the development database.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { parse } from 'dotenv';

const envFile = fileURLToPath(new URL('../.env.test', import.meta.url));

export function loadTestEnv(): Record<string, string> {
  let parsed: Record<string, string>;
  try {
    parsed = parse(readFileSync(envFile));
  } catch {
    throw new Error('Missing server/.env.test. Copy server/.env.test.example and fill it in.');
  }

  const url = parsed.DATABASE_URL;
  if (!url) {
    throw new Error('server/.env.test must set DATABASE_URL.');
  }

  const databaseName = new URL(url).pathname.slice(1);
  if (!databaseName.endsWith('_test')) {
    throw new Error(
      `Refusing to run tests against "${databaseName}": the test database name must end in "_test".`,
    );
  }

  return {
    NODE_ENV: 'test',
    CLIENT_URL: 'http://localhost:5173',
    // Test-only auth values, so .env.test needs nothing but DATABASE_URL. Never used outside tests.
    JWT_SECRET: 'test-only-jwt-secret-0123456789abcdef-0123456789',
    JWT_ISSUER: 'my-portfolio-api-test',
    JWT_AUDIENCE: 'my-portfolio-admin-test',
    ADMIN_PATH: '/test-admin-path-0123',
    // Fake Cloudinary credentials: tests must never reach the real account.
    CLOUDINARY_CLOUD_NAME: 'test-cloud',
    CLOUDINARY_API_KEY: '000000000000000',
    CLOUDINARY_API_SECRET: 'test-only-cloudinary-secret',
    CLOUDINARY_ROOT_FOLDER: 'portfolio-test',
    ...parsed,
  };
}
