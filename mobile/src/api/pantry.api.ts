import { api } from './client';
import type { Paginated } from './types';

export interface PantryProduct {
  id: number;
  nombre: string;
  unidad: string;
  imagenUrl: string | null;
  location: { id: number; nombre: string; icono: string } | null;
}

export interface PantryItem {
  id: number;
  cantidad: number;
  cantidadMinima: number;
  fechaVencimiento: string | null;
  product: PantryProduct;
}

export interface PantryFilters {
  search?: string;
  locationId?: number;
  belowMin?: boolean;
  page?: number;
  limit?: number;
}

export function listPantry(filters: PantryFilters = {}) {
  const q = new URLSearchParams();
  if (filters.search) q.set('search', filters.search);
  if (filters.locationId) q.set('locationId', String(filters.locationId));
  if (filters.belowMin) q.set('belowMin', 'true');
  if (filters.page) q.set('page', String(filters.page));
  if (filters.limit) q.set('limit', String(filters.limit));

  const qs = q.toString();
  return api<Paginated<PantryItem>>(`/pantry${qs ? `?${qs}` : ''}`);
}

/** Ajuste incremental de stock (+1 al reponer, −1 al consumir). */
export function adjustPantry(id: number, delta: number) {
  return api<PantryItem>(`/pantry/${id}/adjust`, { method: 'POST', body: { delta } });
}

export interface AddPantryInput {
  productId: number;
  cantidad: number;
  cantidadMinima: number;
  /** YYYY-MM-DD, o null si no tiene vencimiento. */
  fechaVencimiento?: string | null;
}

/** Suma un producto del catálogo a la despensa con su stock inicial. */
export function addPantryItem(input: AddPantryInput) {
  return api<PantryItem>('/pantry', { method: 'POST', body: input });
}
