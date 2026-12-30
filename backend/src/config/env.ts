import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

process.env.APP_STAGE = process.env.APP_STAGE || 'dev';

const stage = process.env.APP_STAGE;

// In production, Docker / the host injects env vars directly into process.env
if (stage === 'dev') {
  dotenv.config({ path: path.resolve(process.cwd(), '.env.dev') });
  dotenv.config({ path: path.resolve(process.cwd(), '.env') }); // fallback
} else if (stage === 'test') {
  dotenv.config({ path: path.resolve(process.cwd(), '.env.test') });
}

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  APP_STAGE: z.enum(['dev', 'test', 'production']).default('dev'),

  // Server
  PORT: z.coerce.number().int().positive().default(3000),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),

  // Data Layer
  DATABASE_URL: z
    .string()
    .refine(
      (val) => val.startsWith('postgresql://') || val.startsWith('postgres://'),
      'Must be a valid PostgreSQL connection string'
    ),
  REDIS_URL: z
    .string()
    .refine(
      (val) => val.startsWith('redis://') || val.startsWith('rediss://'),
      'Must be a valid Redis connection string'
    ),

  // JWT (Dual-Token Auth)
  JWT_ACCESS_SECRET: z.string().min(32, 'Must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'Must be at least 32 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  // Google OAuth 2.0
  GOOGLE_CLIENT_ID: z.string().min(1, 'Required for Google OAuth'),
  GOOGLE_CLIENT_SECRET: z.string().min(1, 'Required for Google OAuth'),
  GOOGLE_CALLBACK_URL: z.string().url(),

  // Media Uploads (local bind mount -> Nginx /uploads)
  UPLOAD_DIR: z.string().default('./uploads'),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env: Env = parsed.data;

export const isProd = () => env.APP_STAGE === 'production';
export const isDev = () => env.APP_STAGE === 'dev';
export const isTest = () => env.APP_STAGE === 'test';

export default env;