import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';
import { AppError } from '../utils/app.error.js';

/** Valida req.body contra un esquema Zod. Reemplaza el body por el dato parseado. */
export const validate =
  (schema: ZodTypeAny): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(AppError.badRequest('Datos inválidos', result.error.flatten().fieldErrors));
    }
    req.body = result.data;
    next();
  };
