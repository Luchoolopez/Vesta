import { api } from './client';
import type { Unidad } from './product.api';

/** Tope de fotos por recibo (tiene que coincidir con MAX_IMAGENES del backend). */
export const MAX_FOTOS_RECIBO = 5;

/** Qué va a pasar con el producto cuando se confirme el recibo. */
export type AccionRecibo = 'reponer' | 'agregar';

export interface ItemDetectado {
  nombre: string;
  cantidad: number;
  unidad: Unidad;
  /** Producto del catálogo con el que matcheó la IA, si lo hubo. */
  productId: number | null;
  locationId: number | null;
  accion: AccionRecibo;
  /** Cuánto hay hoy en la despensa (solo cuando se repone). */
  cantidadActual: number | null;
  /** `YYYY-MM-DD` o null. La IA no la lee del ticket: se carga a mano. */
  fechaVencimiento?: string | null;
}

export interface ResultadoConfirmacion {
  repuestos: number;
  agregados: number;
  productosCreados: number;
}

/** Manda las fotos del recibo para que la IA las lea. No toca la despensa. */
export function scanReceipt(imagenes: string[]) {
  return api<{ items: ItemDetectado[] }>('/receipts/scan', {
    method: 'POST',
    body: { imagenes },
  });
}

/** Impacta en la despensa el recibo ya revisado por la persona. */
export function confirmReceipt(items: ItemDetectado[]) {
  return api<ResultadoConfirmacion>('/receipts/confirm', {
    method: 'POST',
    body: {
      items: items.map((i) => ({
        nombre: i.nombre,
        cantidad: i.cantidad,
        unidad: i.unidad,
        productId: i.productId,
        locationId: i.locationId,
        fechaVencimiento: i.fechaVencimiento ?? null,
      })),
    },
  });
}
