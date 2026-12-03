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

  google: {
    /**
     * Client IDs de OAuth de Google que pueden emitir tokens para Vesta (web,
     * iOS y Android, separados por coma). El ID token que manda la app tiene
     * que estar dirigido a alguno de estos: si no, alguien podría loguearse con
     * un token emitido para otra app. Vacío = login con Google deshabilitado.
     */
    clientIds: (process.env.GOOGLE_CLIENT_IDS ?? '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean),
  },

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
    // 3.5-flash quedó deprecado (Google lo redirige a 3.6): se usa 3.6 directo.
    model: process.env.GEMINI_MODEL ?? 'gemini-3.6-flash',
    /** Respaldo cuando el principal está saturado (503) o sin cuota (429). */
    fallbackModel: process.env.GEMINI_FALLBACK_MODEL ?? 'gemini-3.5-flash-lite',
    /**
     * Modelo rápido para texto: plan de dieta, pasos de cada comida y recetas.
     * Medido el 29/11/2026 con el mismo pedido de 4 días: flash-lite + esquema
     * JSON respondía en 9-12 s con las calorías a ±10 kcal del objetivo, contra
     * 31-67 s del flash. Leer recibos (fotos) sigue usando `model`.
     */
    fastModel: process.env.GEMINI_FAST_MODEL ?? 'gemini-3.5-flash-lite',
    /**
     * Cuánto "razona" el modelo antes de responder. Gemini 3 ya NO acepta
     * `thinkingBudget: 0` (flash lo ignoraba y pensaba ~5.000 tokens; flash-lite
     * respondía 400). MINIMAL es lo más rápido; algunos modelos (ej. 3.8) no lo
     * aceptan y ahí `ai.service` reintenta sin fijar nivel.
     */
    thinkingLevel: process.env.GEMINI_THINKING_LEVEL ?? 'MINIMAL',
    suggestRateLimit: Number(process.env.AI_SUGGEST_RATE_LIMIT ?? 5),
    suggestRateWindowMin: Number(process.env.AI_SUGGEST_RATE_WINDOW_MIN ?? 60),
  },
} as const;

export const isDev = config.env === 'development';

/**
 * En producción, arrancar con un JWT secret de ejemplo equivale a firmar
 * tokens que cualquiera puede forjar leyendo este mismo archivo. Falla al
 * boot en vez de arrancar igual: el síntoma de dejarlo pasar sería "cualquiera
 * puede loguearse como cualquiera", carísimo de detectar después del hecho.
 */
if (config.env === 'production') {
  const PLACEHOLDER_PATTERN = /cambiar|dev_secret|dev_refresh|change_me/i;
  if (
    PLACEHOLDER_PATTERN.test(config.jwt.secret) ||
    PLACEHOLDER_PATTERN.test(config.jwt.refreshSecret)
  ) {
    throw new Error(
      'JWT_SECRET / JWT_REFRESH_SECRET tienen valores de ejemplo. Generá secrets ' +
        'random antes de arrancar en producción: ' +
        `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`,
    );
  }
}
