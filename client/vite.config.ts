import { createHash } from 'node:crypto';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// The server's rule for ADMIN_PATH (server/src/config/env.ts): "/" + at least 12 of [A-Za-z0-9_-].
const ADMIN_PATH_PATTERN = /^\/[A-Za-z0-9_-]{12,}$/;

/**
 * SHA-256 (hex) of the secret admin path, or "" when it isn't set (admin disabled). Only this hash is
 * put in the bundle, never the path itself (docs/admin.md#where-it-lives).
 */
export function adminPathHash(value: string | undefined): string {
  const adminPath = value?.trim();
  if (!adminPath) return '';
  if (!ADMIN_PATH_PATTERN.test(adminPath)) {
    throw new Error(
      'ADMIN_PATH in client/.env must be "/" followed by at least 12 of A-Z a-z 0-9 _ - (the same value as server/.env).',
    );
  }
  return createHash('sha256').update(adminPath).digest('hex');
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // '' loads every variable, not only VITE_ ones. ADMIN_PATH is read here and never exposed.
  const env = loadEnv(mode, import.meta.dirname, '');
  const hash = adminPathHash(env.ADMIN_PATH);
  if (!hash && mode !== 'test') {
    console.warn('[admin] ADMIN_PATH is not set in client/.env: the admin area is disabled.');
  }

  return {
    plugins: [react(), tailwindcss()],
    define: {
      __ADMIN_PATH_HASH__: JSON.stringify(hash),
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': 'http://localhost:4000',
      },
    },
  };
});
