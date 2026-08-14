import { config } from 'dotenv'
import { existsSync } from 'fs'
import { resolve } from 'path'

// From apps/api/src/config or apps/api/dist/config → monorepo root, then apps/api/.env
const envCandidates = [
  resolve(__dirname, '../../../../.env'),
  resolve(__dirname, '../../.env'),
  resolve(process.cwd(), '../../.env'),
  resolve(process.cwd(), '.env'),
]

for (const envPath of envCandidates) {
  if (existsSync(envPath)) {
    config({ path: envPath })
  }
}

export const env = {
  databaseUrl: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/ai_tech_radar?schema=public',
  redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
  demoUserId: process.env.DEMO_USER_ID ?? '',
  openaiApiKey: process.env.OPENAI_API_KEY ?? '',
  openaiBaseUrl: process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1',
  openaiModel: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
  unsplashAccessKey: process.env.UNSPLASH_ACCESS_KEY ?? '',
  apiPort: Number(process.env.API_PORT ?? 3001),
  apiHost: process.env.API_HOST ?? '0.0.0.0',
  /** Comma-separated list of allowed origins (web app + chrome-extension://<id>). */
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-jwt-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  appUrl: process.env.APP_URL ?? 'http://localhost:5173',
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
}
