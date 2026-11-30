import rateLimit from 'express-rate-limit';
import type { Request } from 'express';
import { config } from './config.js';

/** Limiter general de hardening (todas las rutas). */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Limiter dedicado y agresivo para la generación de recetas con IA.
 * Protege el presupuesto: N sugerencias por ventana, keyed por hogar.
 * Va DESPUÉS de authenticate (usa req.auth.householdId).
 */
export const aiSuggestLimiter = rateLimit({
  windowMs: config.ai.suggestRateWindowMin * 60 * 1000,
  limit: config.ai.suggestRateLimit,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => String(req.auth?.householdId ?? 'anon'),
  handler: (_req, res) => {
    res.status(429).json({
      error: `Alcanzaste el límite de ${config.ai.suggestRateLimit} sugerencias por hora. Probá más tarde.`,
    });
  },
});

/**
 * Freno a fuerza bruta en el login. Keyed por IP + email: alguien probando
 * contraseñas contra una cuenta puntual se frena rápido, sin bloquear a otras
 * personas que comparten la misma IP (red hogareña, NAT de oficina, etc.).
 */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => `${req.ip}:${String(req.body?.email ?? '').toLowerCase()}`,
  handler: (_req, res) => {
    res.status(429).json({
      error: 'Demasiados intentos. Esperá unos minutos y volvé a probar.',
    });
  },
});

/**
 * Limiter de recuperación de contraseña, keyed por IP.
 *
 * Cada pedido manda un mail: sin tope, alguien puede quemar la cuota de Resend
 * o usar la app para llenarle la casilla a otro. 5 por hora alcanza de sobra
 * para alguien que de verdad se olvidó la contraseña.
 */
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: 'Demasiados intentos. Esperá una hora y volvé a probar.',
    });
  },
});

/**
 * Generar el plan semanal de dieta: es el pedido más caro a la IA (28 comidas),
 * así que tiene su propio tope, por persona y separado del de recetas.
 */
export const aiPlanLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => String(req.auth?.userId ?? 'anon'),
  handler: (_req, res) => {
    res.status(429).json({
      error: 'Ya generaste varios planes en la última hora. Probá de nuevo más tarde.',
    });
  },
});

/**
 * Pasos de una comida del plan. Es un pedido chico y se dispara al abrir cada
 * comida por primera vez, así que el tope es holgado: solo frena abusos.
 */
export const aiMealStepsLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => String(req.auth?.userId ?? 'anon'),
  handler: (_req, res) => {
    res.status(429).json({
      error: 'Abriste muchas recetas nuevas seguidas. Esperá un rato y volvé a probar.',
    });
  },
});

/** Cambiar una comida del plan: un pedido chico, pero que se puede tocar en cadena. */
export const aiMealSwapLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => String(req.auth?.userId ?? 'anon'),
  handler: (_req, res) => {
    res.status(429).json({
      error: 'Ya cambiaste varias comidas en la última hora. Probá de nuevo más tarde.',
    });
  },
});
