import { z } from 'zod';
const databaseUrl = z.string().url().refine(v => /^postgres(ql)?:/.test(v), 'Expected PostgreSQL URL');
const origin = z.url().refine(v => new URL(v).origin === v, 'Expected origin without path');
const flag = z.enum(['true', 'false']).default('false').transform(v => v === 'true');
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(3).default(0),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: databaseUrl,
  RECEIPT_AGENT_TOKEN: z.string().min(32).optional(),
  RECEIPT_CANTEEN_ID: z.uuid().optional(),
  MIGRATION_DATABASE_URL: databaseUrl.optional(),
  SUPABASE_URL: z.url().refine(v => v.startsWith('https://') && new URL(v).origin === v, 'Expected HTTPS project origin').optional(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(20).refine(v => v.startsWith('sb_publishable_'), 'Expected publishable key, never a secret key').optional(),
  FRONTEND_ORIGIN: origin, // Student origin; retained for existing environment files.
  CANTEEN_ORIGIN: origin.default('http://localhost:5174'),
  ADMIN_ORIGIN: origin.default('http://localhost:5175'),
  ADMIN_ACCESS_PASSWORD: z.string().min(8).max(256).optional(),
  ORDER_MODE: z.enum(['TEST', 'RAZORPAY_TEST']).default('TEST'),
  RAZORPAY_KEY_ID: z.string().regex(/^rzp_test_[A-Za-z0-9]+$/).optional(),
  RAZORPAY_KEY_SECRET: z.string().min(16).optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(32).optional(),
  PAYMENT_WINDOW_MINUTES: z.coerce.number().int().min(1).max(30).default(15),
  SEED_DEVELOPMENT_DATA: flag,
  EMAIL_VERIFICATION_BYPASS: z.literal('false').default('false'),
  SESSION_SECRET: z.string().min(32),
  OTP_SECRET: z.string().min(32),
  SESSION_TTL_SECONDS: z.coerce.number().int().positive().default(43200),
  OTP_TTL_SECONDS: z.coerce.number().int().positive().max(900).default(600),
  JSON_LIMIT_BYTES: z.coerce.number().int().min(1024).max(1048576).default(102400),
  DB_TIMEOUT_MS: z.coerce.number().int().min(100).max(10000).default(2000),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
  OUTBOX_POLL_MS: z.coerce.number().int().min(100).max(60000).default(1000),
  OUTBOX_LEASE_SECONDS: z.coerce.number().int().min(30).max(600).default(60),
  OUTBOX_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(100).default(10),
  OUTBOX_BATCH_SIZE: z.coerce.number().int().min(1).max(100).default(25),
  EMAIL_PROVIDER: z.enum(['console', 'http', 'supabase']).default('console'),
  EMAIL_API_URL: z.url().optional(),
  EMAIL_API_KEY: z.string().optional(),
  EMAIL_FROM: z.email().optional(),
  LOG_LEVEL: z.enum(['info', 'silent']).default('info'),
}).superRefine((v, ctx) => {
  if (v.ORDER_MODE === 'RAZORPAY_TEST' && (!v.RAZORPAY_KEY_ID || !v.RAZORPAY_KEY_SECRET || !v.RAZORPAY_WEBHOOK_SECRET)) ctx.addIssue({ code: 'custom', message: 'Razorpay test checkout requires test keys and a webhook secret' });
  if (Boolean(v.SUPABASE_URL) !== Boolean(v.SUPABASE_PUBLISHABLE_KEY) || (v.EMAIL_PROVIDER === 'supabase' && !v.SUPABASE_URL)) {
    ctx.addIssue({ code: 'custom', message: 'Supabase requires project URL and publishable key together' });
  }
  const deployed = ['staging', 'production'].includes(v.APP_ENV) || v.NODE_ENV === 'production';
  if (deployed && !v.SUPABASE_URL) ctx.addIssue({ code: 'custom', message: 'Deployed environments require Supabase Auth configuration' });
  if (deployed && (v.SEED_DEVELOPMENT_DATA || v.EMAIL_PROVIDER === 'console' || [v.FRONTEND_ORIGIN, v.CANTEEN_ORIGIN].some(value => !value.startsWith('https://')))) {
    ctx.addIssue({ code: 'custom', message: 'Deployed environments require HTTPS, real email and disabled development seeds' });
  }
  if (new Set([v.FRONTEND_ORIGIN, v.CANTEEN_ORIGIN, v.ADMIN_ORIGIN]).size !== 3) ctx.addIssue({ code: 'custom', message: 'Each portal requires a distinct origin' });
  if (v.EMAIL_PROVIDER === 'http' && (!v.EMAIL_API_URL?.startsWith('https://') || !v.EMAIL_API_KEY || !v.EMAIL_FROM)) {
    ctx.addIssue({ code: 'custom', message: 'HTTP email requires HTTPS URL, API key and sender' });
  }
  if (deployed && (new URL(v.DATABASE_URL).searchParams.get('sslmode') !== 'verify-full' || v.SESSION_SECRET === v.OTP_SECRET || [v.SESSION_SECRET, v.OTP_SECRET].some(secret => secret.startsWith('replace-')))) {
    ctx.addIssue({ code: 'custom', message: 'Deployed environments require verified database TLS and distinct secrets' });
  }
});
export type Config = z.infer<typeof envSchema>;
export function loadConfig(input: NodeJS.ProcessEnv = process.env): Config {
  const result = envSchema.safeParse(input);
  if (!result.success) throw new Error(`Invalid environment configuration: ${result.error.issues.map(i => i.path.join('.') || 'deployment policy').join(', ')}`);
  return result.data;
}
