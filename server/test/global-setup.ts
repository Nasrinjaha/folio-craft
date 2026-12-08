// Runs once before all test files: brings the test database up to the latest migration.
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { loadTestEnv } from './load-test-env.js';

const serverDir = fileURLToPath(new URL('..', import.meta.url));

export default function setup(): void {
  const testEnv = loadTestEnv();

  execSync('npx prisma migrate deploy', {
    cwd: serverDir,
    env: { ...process.env, ...testEnv },
    stdio: 'inherit',
  });
}
