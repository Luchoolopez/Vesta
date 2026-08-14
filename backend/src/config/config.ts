import dotenv from 'dotenv';

dotenv.config();

export const config = {
  env: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.BACKEND_PORT ?? 3000),

  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    name: process.env.DB_NAME ?? 'midespensa',
    user: process.env.DB_USER ?? 'midespensa_user',
    password: process.env.DB_PASSWORD ?? 'midespensa_password',
  },

  jwt: {
    secret: process.env.JWT_SECRET ?? 'dev_secret_change_me',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'dev_refresh_secret_change_me',
  },

  clientUrl: process.env.CLIENT_URL ?? '*',

  ai: {
    apiKey: process.env.GEMINI_API_KEY ?? '',
    model: process.env.GEMINI_MODEL ?? 'gemini-2.0-flash',
    suggestRateLimit: Number(process.env.AI_SUGGEST_RATE_LIMIT ?? 5),
    suggestRateWindowMin: Number(process.env.AI_SUGGEST_RATE_WINDOW_MIN ?? 60),
  },
} as const;

export const isDev = config.env === 'development';
