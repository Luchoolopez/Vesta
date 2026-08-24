import { config } from '../config/config.js';

/**
 * Fecha calendario (`YYYY-MM-DD`) en la zona horaria del hogar.
 *
 * No alcanza con `new Date().toISOString().slice(0, 10)`: `toISOString()`
 * siempre devuelve UTC y los contenedores corren en UTC, así que después de las
 * 21:00 en Argentina (UTC-3) el backend ya creía que era el día siguiente. Un
 * producto que vencía hoy desaparecía de "por vencer" a la noche.
 *
 * `en-CA` se usa porque es el locale que formatea como `YYYY-MM-DD`.
 */
const formateador = new Intl.DateTimeFormat('en-CA', {
  timeZone: config.timezone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** `YYYY-MM-DD` de hoy en la zona del hogar. */
export function hoy(): string {
  return formateador.format(new Date());
}

/**
 * `YYYY-MM-DD` de hoy más `dias`, en la zona del hogar.
 *
 * Suma sobre la fecha calendario (no sobre el instante), así que no se corre por
 * cambios de horario de verano.
 */
export function fechaEn(dias: number): string {
  const [anio, mes, dia] = hoy().split('-').map(Number);
  // El mes va 0-based y se usa UTC para que sumar días sea aritmética pura.
  const d = new Date(Date.UTC(anio, mes - 1, dia + dias));
  return d.toISOString().slice(0, 10);
}

/**
 * Cuántos días calendario faltan hasta `fecha` (`YYYY-MM-DD`), en la zona del
 * hogar. Negativo si ya pasó.
 *
 * Se compara fecha contra fecha y no instante contra instante: "mañana" es una
 * cuestión de calendario, no de 24 horas exactas.
 */
export function diasHasta(fecha: string): number {
  const aUTC = (iso: string) => {
    const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
    return Date.UTC(a, m - 1, d);
  };

  return Math.round((aUTC(fecha) - aUTC(hoy())) / 86_400_000);
}
