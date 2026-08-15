import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/app.error.js';
import { isDev } from '../config/config.js';

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  // Errores de validación Zod (p. ej. query params parseados en el controller).
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Datos inválidos', details: err.flatten().fieldErrors });
    return;
  }

  console.error('❌ Error no controlado:', err);
  res.status(500).json({
    error: 'Error interno del servidor',
    ...(isDev && err instanceof Error ? { message: err.message } : {}),
  });
}

/** 404 para rutas no encontradas. */
export function notFoundMiddleware(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Ruta no encontrada' });
}
