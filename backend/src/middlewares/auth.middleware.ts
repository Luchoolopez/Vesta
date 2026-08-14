import type { RequestHandler } from 'express';
import { verifyAccessToken } from '../utils/jwt.handle.js';
import { AppError } from '../utils/app.error.js';

/** Verifica el JWT del header Authorization y expone req.auth. */
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(AppError.unauthorized('Falta el token de acceso'));
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = verifyAccessToken(token);
    req.auth = { userId: payload.sub, householdId: payload.householdId };
    next();
  } catch {
    next(AppError.unauthorized('Token inválido o expirado'));
  }
};
