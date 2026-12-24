import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5001),
  MONGODB_URI: z
    .string({ error: 'is required' })
    .regex(/^mongodb(\+srv)?:\/\//, 'must start with mongodb:// or mongodb+srv://'),
  CLIENT_ORIGIN: z.url('must be a URL').default('http://localhost:5173'),
  JWT_SECRET: z.string({ error: 'is required' }).min(32, 'must be at least 32 characters'),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/, 'must look like 30m, 12h or 1d')
    .default('1d'),
  ALLOW_PRIVATE_MONITORS: z.enum(['true', 'false'], 'must be true or false').optional(),
});

export function parseEnv(source) {
  const result = envSchema.safeParse(source);
  if (result.success) {
    const { ALLOW_PRIVATE_MONITORS: allowPrivate, ...env } = result.data;
    return {
      ...env,
      ALLOW_PRIVATE_MONITORS: allowPrivate ? allowPrivate === 'true' : env.NODE_ENV !== 'production',
    };
  }

  const problems = result.error.issues.map((issue) => `  - ${issue.path[0]} ${issue.message}`);
  throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`);
}
