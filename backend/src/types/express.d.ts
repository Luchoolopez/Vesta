import 'express';

declare global {
  namespace Express {
    interface Request {
      /** Datos del usuario autenticado, inyectados por auth.middleware. */
      auth?: {
        userId: number;
        householdId: number;
      };
    }
  }
}
