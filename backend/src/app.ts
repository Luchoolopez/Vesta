import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { corsOptions } from './config/cors.js';
import apiRouter from './routes/index.js';
import { errorMiddleware, notFoundMiddleware } from './middlewares/error.middleware.js';

/** Crea y configura la app Express. */
export function createApp() {
  const app = express();

  // Seguridad y parsing
  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(express.json());

  // Rate limit general (hardening). El limiter dedicado de IA va en su ruta (Fase 4).
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  // Rutas
  app.use('/api', apiRouter);

  // 404 + errores (siempre al final)
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
