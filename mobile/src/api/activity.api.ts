import { api } from './client';
import type { Paginated } from './types';

export type AccionActividad =
  | 'producto_creado'
  | 'producto_editado'
  | 'producto_borrado'
  | 'stock_repuesto'
  | 'stock_consumido'
  | 'comprado'
  | 'recibo_cargado'
  | 'miembro_entro'
  | 'miembro_salio';

export interface Movimiento {
  id: number;
  /** Nombre de quien lo hizo, copiado al momento del movimiento. */
  actor: string;
  accion: AccionActividad;
  objeto: string;
  cantidad: number | null;
  fecha: string;
}

export function getActivity(page = 1) {
  return api<Paginated<Movimiento>>(`/activity?page=${page}&limit=30`);
}
