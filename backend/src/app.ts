import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { corsOptions } from './config/cors.js';
import { generalLimiter } from './config/rateLimit.js';
import apiRouter from './routes/index.js';
import { errorMiddleware, notFoundMiddleware } from './middlewares/error.middleware.js';

export function createApp() {
  const app = express();

  // Seguridad y parsing
  app.use(helmet());
  app.use(cors(corsOptions));
  // Las fotos del recibo viajan en base64, así que ese endpoint necesita un
  // límite mucho más alto. Va antes del parser general: body-parser marca el
  // body como parseado, así que el de abajo no lo vuelve a leer.
  app.use('/api/receipts', express.json({ limit: '20mb' }));
  app.use(express.json());

  // Rate limit general (hardening). El limiter dedicado de IA va en su ruta (Fase 4).
  app.use(generalLimiter);

  // Rutas
  app.use('/api', apiRouter);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
