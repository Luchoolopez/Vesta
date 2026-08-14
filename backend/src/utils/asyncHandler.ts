import type { RequestHandler } from 'express';

/**
 * Envuelve un handler async para que los errores lleguen al errorMiddleware.
 * (Express 4 no captura rechazos de promesas automáticamente.)
 */
export const asyncHandler =
  (fn: RequestHandler): RequestHandler =>
  (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);
