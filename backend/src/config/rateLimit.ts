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
