import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig, { adminPathHash } from './vite.config.ts';

/** The admin path the tests use, whatever client/.env says. */
const TEST_ADMIN_PATH = '/test-admin-path-0123';

// Component tests: jsdom + Testing Library, reusing the Vite config (React plugin, `@` alias).
export default defineConfig((configEnv) =>
  mergeConfig(
    viteConfig(configEnv),
    defineConfig({
      define: {
        __ADMIN_PATH_HASH__: JSON.stringify(adminPathHash(TEST_ADMIN_PATH)),
      },
      test: {
        environment: 'jsdom',
        include: ['test/**/*.test.{ts,tsx}'],
        setupFiles: ['./test/setup.ts'],
      },
    }),
  ),
);
