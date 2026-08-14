/** Error de aplicación con status HTTP, para respuestas controladas. */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace?.(this, AppError);
  }

  static badRequest(msg: string, details?: unknown) {
    return new AppError(400, msg, details);
  }
  static unauthorized(msg = 'No autorizado') {
    return new AppError(401, msg);
  }
  static forbidden(msg = 'Prohibido') {
    return new AppError(403, msg);
  }
  static notFound(msg = 'No encontrado') {
    return new AppError(404, msg);
  }
  static tooMany(msg = 'Demasiadas solicitudes') {
    return new AppError(429, msg);
  }
  static serviceUnavailable(msg = 'Servicio no disponible') {
    return new AppError(503, msg);
  }
}
