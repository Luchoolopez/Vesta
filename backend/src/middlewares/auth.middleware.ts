import type { RequestHandler } from 'express';
import { verifyAccessToken } from '../utils/jwt.handle.js';
import { AppError } from '../utils/app.error.js';
import { User } from '../models/index.js';

/**
 * Verifica el JWT del header Authorization y expone `req.auth`.
 *
 * El `householdId` se lee **de la base**, no del token, aunque el token lo
 * traiga. El token se firma una vez y no cambia más, pero el hogar sí cambia:
 * al aceptar una invitación o al ser sacado del hogar. Sacándolo del token
 * pasaban dos cosas feas:
 *
 * - Quien aceptaba una invitación seguía viendo su despensa vieja hasta volver
 *   a iniciar sesión, así que unirse a un hogar parecía no hacer nada.
 * - Quien era expulsado conservaba el acceso al hogar hasta que venciera su
 *   token.
 *
 * Cuesta una consulta por clave primaria en cada request; a cambio, el hogar
 * que ve la app es siempre el de verdad.
 */
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(AppError.unauthorized('Falta el token de acceso'));
  }

  const token = header.slice('Bearer '.length).trim();

  let userId: number;
  try {
    userId = verifyAccessToken(token).sub;
  } catch {
    return next(AppError.unauthorized('Token inválido o expirado'));
  }

  User.findByPk(userId, { attributes: ['id', 'householdId'] })
    .then((user) => {
      if (!user) return next(AppError.unauthorized('La cuenta ya no existe'));
      req.auth = { userId: user.id, householdId: user.householdId };
      next();
    })
    .catch(next);
};
