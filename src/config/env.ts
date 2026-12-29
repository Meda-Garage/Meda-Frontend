import { z } from 'zod';

/**
 * The only place that reads `import.meta.env`.
 * Everything here ends up in the browser bundle, so it must never hold a secret.
 */
const envSchema = z.object({
  VITE_API_URL: z.url({ protocol: /^https?$/ }),
  VITE_APP_NAME: z.string().min(1).default('Meda Garage'),
  VITE_APP_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
  }
  if (
    parsed.data.VITE_APP_ENV === 'production' &&
    !parsed.data.VITE_API_URL.startsWith('https://')
  ) {
    throw new Error('Invalid environment variables:\nVITE_API_URL must use https in production');
  }
  return parsed.data;
}

export const env = parseEnv(import.meta.env);
