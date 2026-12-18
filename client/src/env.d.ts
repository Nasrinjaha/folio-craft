// Build-time constants set by `define` in vite.config.ts. This file is a module
// (moduleDetection: force), so they're declared global explicitly.
declare global {
  /** SHA-256 (hex) of the secret admin path; "" when the admin area is disabled. */
  const __ADMIN_PATH_HASH__: string;
}

export {};
