import 'dotenv/config';
import crypto from 'node:crypto';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().min(1).optional(),
  JWT_SECRET: z.string().min(32).optional(),
  JWT_EXPIRES_IN: z.string().default('12h'),
  COOKIE_SECRET: z.string().min(16).optional(),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:5174'),
  STORAGE_DIR: z.string().default('../storage'),
  OLLAMA_BASE_URL: z.string().url().default('http://127.0.0.1:11434'),
  OLLAMA_CHAT_MODEL: z.string().min(1).default('qwen2.5:1.5b'),
  OLLAMA_VISION_MODEL: z.string().min(1).default('moondream'),
  OLLAMA_EMBED_MODEL: z.string().min(1).default('all-minilm'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === 'production') {
  if (!data.DATABASE_URL || !data.JWT_SECRET || !data.COOKIE_SECRET) {
    console.error('Production requires DATABASE_URL, JWT_SECRET, and COOKIE_SECRET.');
    process.exit(1);
  }
}

export const env = {
  nodeEnv: data.NODE_ENV,
  isProduction: data.NODE_ENV === 'production',
  port: data.PORT,
  databaseUrl: data.DATABASE_URL ?? '',
  jwtSecret: data.JWT_SECRET ?? crypto.randomBytes(32).toString('hex'),
  jwtExpiresIn: data.JWT_EXPIRES_IN,
  cookieSecret: data.COOKIE_SECRET ?? crypto.randomBytes(24).toString('hex'),
  corsOrigins: data.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  storageDir: data.STORAGE_DIR,
  ollamaBaseUrl: data.OLLAMA_BASE_URL.replace(/\/$/, ''),
  ollamaChatModel: data.OLLAMA_CHAT_MODEL,
  ollamaVisionModel: data.OLLAMA_VISION_MODEL,
  ollamaEmbedModel: data.OLLAMA_EMBED_MODEL,
} as const;
