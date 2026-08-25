import dotenv from 'dotenv';

dotenv.config();

export const config = {
  env: process.env.NODE_ENV ?? 'development',
  // Railway (y la mayoría de los PaaS) asignan el puerto ellos mismos vía
  // `PORT` y enrutan el tráfico ahí: si el server escucha en otro puerto, el
  // healthcheck falla y el deploy nunca queda "up". BACKEND_PORT es el nombre
  // que usa docker-compose en local, donde no hay ningún PORT externo.
  port: Number(process.env.PORT ?? process.env.BACKEND_PORT ?? 3000),

  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    name: process.env.DB_NAME ?? 'vesta',
    user: process.env.DB_USER ?? 'vesta_user',
    password: process.env.DB_PASSWORD ?? 'vesta_password',
    /**
     * Cómo se sincroniza el schema al arrancar.
     * - 'safe' (default): solo crea tablas que falten.
     * - 'alter': deja que Sequelize modifique el schema. Solo para desarrollo,
     *   y sabiendo que duplica índices en cada arranque.
     */
    sync: process.env.DB_SYNC === 'alter' ? 'alter' : 'safe',
  },

  jwt: {
    secret: process.env.JWT_SECRET ?? 'dev_secret_change_me',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'dev_refresh_secret_change_me',
  },

  clientUrl: process.env.CLIENT_URL ?? '*',

  mail: {
    apiKey: process.env.RESEND_API_KEY ?? '',
    /**
     * Remitente. Sin dominio verificado en Resend hay que usar su casilla
     * compartida, que solo puede escribirle a la dueña de la cuenta. Cuando
     * haya dominio propio, se cambia por `Vesta <hola@tudominio.com>`.
     */
    from: process.env.MAIL_FROM?.trim() || 'Vesta <onboarding@resend.dev>',
  },

  /**
   * Zona horaria con la que se calculan las fechas de vencimiento. Los
   * contenedores corren en UTC, así que sin esto "hoy" se adelantaba a las 21:00.
   */
  timezone: process.env.APP_TIMEZONE ?? 'America/Argentina/Buenos_Aires',

  ai: {
    apiKey: process.env.GEMINI_API_KEY ?? '',
    /**
     * Modelo concreto, NO un alias `-latest`: medido el 21/08/2026,
     * `gemini-flash-latest` devolvía 503 ("high demand") de forma sostenida y
     * tardaba 40-80s por intento, mientras `gemini-3.5-flash` resolvía el mismo
     * recibo en 2,1s. Los alias apuntan a lo más popular y por eso se saturan.
     */
    model: process.env.GEMINI_MODEL ?? 'gemini-3.5-flash',
    /** Respaldo cuando el principal está saturado (503). */
    fallbackModel: process.env.GEMINI_FALLBACK_MODEL ?? 'gemini-3.1-flash-lite',
    suggestRateLimit: Number(process.env.AI_SUGGEST_RATE_LIMIT ?? 5),
    suggestRateWindowMin: Number(process.env.AI_SUGGEST_RATE_WINDOW_MIN ?? 60),
  },
} as const;

export const isDev = config.env === 'development';
