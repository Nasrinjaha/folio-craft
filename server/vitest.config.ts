import { defineConfig } from 'vitest/config';

import { loadTestEnv } from './test/load-test-env.js';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    env: loadTestEnv(),
    globalSetup: ['./test/global-setup.ts'],
    // All files share one test database, so run them one at a time.
    fileParallelism: false,
  },
});
