// Validates the server's environment once at startup (see docs/security.md#secrets).
import { z } from 'zod';

// A required Cloudinary credential that isn't the .env.example placeholder.
const cloudinaryValue = z
  .string()
  .trim()
  .min(1, 'is required (Cloudinary console → Settings → API Keys)')
  .refine((value) => !value.startsWith('replace-with'), {
    message: 'is still the .env.example placeholder',
  });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_URL: z.url(),
  DATABASE_URL: z.string().startsWith('postgresql://'),
  // Signs the admin access tokens (docs/security.md#jwt-secret).
  JWT_SECRET: z
    .string()
    .refine((value) => Buffer.byteLength(value, 'utf8') >= 32, {
      message: 'must be at least 32 bytes (generate one with: openssl rand -base64 48)',
    })
    .refine((value) => !value.startsWith('replace-with'), {
      message: 'is still the .env.example placeholder; generate a real secret',
    }),
  JWT_ISSUER: z.string().trim().min(1),
  JWT_AUDIENCE: z.string().trim().min(1),
  // The secret admin route, e.g. "/studio-8f3k2q9x7m1p" (docs/admin.md).
  ADMIN_PATH: z
    .string()
    .regex(/^\/[A-Za-z0-9_-]{12,}$/, 'must be "/" followed by at least 12 of A-Z a-z 0-9 _ -')
    .refine((value) => !value.startsWith('/replace-with'), {
      message: 'is still the .env.example placeholder; generate a random path',
    }),
  // Signed uploads and the Admin API (docs/database.md#image-uploads-cloudinary). Server only.
  CLOUDINARY_CLOUD_NAME: cloudinaryValue,
  CLOUDINARY_API_KEY: cloudinaryValue,
  CLOUDINARY_API_SECRET: cloudinaryValue,
  // The one folder uploads go to and assets are accepted from, e.g. "portfolio" (no slashes at the ends).
  CLOUDINARY_ROOT_FOLDER: z
    .string()
    .trim()
    .regex(
      /^[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+)*$/,
      'must be a folder name like "portfolio" (letters, digits, _ or -, no leading or trailing "/")',
    )
    .default('portfolio'),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    console.error(`Invalid environment variables:\n${problems}`);
    process.exit(1);
  }

  return result.data;
}

export const env = loadEnv();
