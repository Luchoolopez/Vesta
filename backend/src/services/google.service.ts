import { OAuth2Client } from 'google-auth-library';
import { config } from '../config/config.js';
import { AppError } from '../utils/app.error.js';

/** Lo que Vesta usa de una cuenta de Google, ya verificado. */
export interface PerfilGoogle {
  /** ID estable de la cuenta de Google (no cambia aunque cambie el email). */
  googleId: string;
  email: string;
  nombre: string;
  apellido: string | null;
  avatarUrl: string | null;
}

const client = new OAuth2Client();

/**
 * Verifica un ID token de Google y devuelve el perfil.
 *
 * `verifyIdToken` chequea la firma contra las claves públicas de Google (las
 * cachea), el emisor, el vencimiento y que el token esté dirigido a uno de
 * nuestros client IDs. Sin ese último chequeo, cualquier token de Google
 * emitido para OTRA app serviría para entrar acá.
 */
export async function verificarIdToken(idToken: string): Promise<PerfilGoogle> {
  if (config.google.clientIds.length === 0) {
    throw AppError.serviceUnavailable('El inicio de sesión con Google no está habilitado');
  }

  let payload;
  try {
    const ticket = await client.verifyIdToken({ idToken, audience: config.google.clientIds });
    payload = ticket.getPayload();
  } catch {
    throw AppError.unauthorized('No pudimos verificar tu cuenta de Google');
  }

  if (!payload?.sub || !payload.email) {
    throw AppError.unauthorized('No pudimos verificar tu cuenta de Google');
  }
  // Un email sin verificar no prueba que la cuenta sea de quien dice: no
  // alcanza para crear ni para vincular una cuenta de Vesta.
  if (!payload.email_verified) {
    throw AppError.unauthorized('Tu cuenta de Google no tiene el email verificado');
  }

  const nombre = payload.given_name?.trim() || payload.name?.trim() || payload.email.split('@')[0];

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    nombre: nombre.slice(0, 120),
    apellido: payload.family_name?.trim().slice(0, 120) || null,
    avatarUrl: payload.picture?.slice(0, 500) || null,
  };
}
