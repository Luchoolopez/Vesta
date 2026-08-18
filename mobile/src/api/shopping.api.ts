import { api } from './client';

export type OrigenItem = 'manual' | 'auto' | 'prediccion';

export interface ShoppingProduct {
  id: number;
  nombre: string;
  unidad: string;
  location: { id: number; nombre: string; icono: string } | null;
  /** Stock actual del producto; null si todavía no está en la despensa. */
  pantryItem: { id: number; cantidad: number; cantidadMinima: number } | null;
}

export interface ShoppingItem {
  id: number;
  nombre: string;
  cantidad: number;
  comprado: boolean;
  /** true si al comprarlo se sumó a la despensa. */
  repuesto: boolean;
  origen: OrigenItem;
  /** null cuando el ítem se cargó como texto libre. */
  product: ShoppingProduct | null;
  /** Ubicación propia de los ítems cargados a mano. */
  location: { id: number; nombre: string; icono: string } | null;
}

export function listShopping() {
  return api<ShoppingItem[]>('/shopping');
}

export interface AddShoppingInput {
  nombre: string;
  locationId?: number | null;
  cantidad?: number;
}

export function addShoppingItem(input: AddShoppingInput) {
  return api<ShoppingItem>('/shopping', { method: 'POST', body: input });
}

export function updateShoppingItem(id: number, input: { comprado?: boolean; cantidad?: number }) {
  return api<ShoppingItem>(`/shopping/${id}`, { method: 'PATCH', body: input });
}

/**
 * Confirma la compra: marca el ítem y, si `reponer`, suma lo comprado al stock.
 * El backend lo hace en una sola transacción y recalcula la sugerencia.
 */
export function purchaseShoppingItem(id: number, input: { cantidad?: number; reponer: boolean }) {
  return api<ShoppingItem>(`/shopping/${id}/purchase`, { method: 'POST', body: input });
}

export function removeShoppingItem(id: number) {
  return api<void>(`/shopping/${id}`, { method: 'DELETE' });
}

/** Borra de una todos los ítems ya comprados. */
export function clearPurchased() {
  return api<{ eliminados: number }>('/shopping/purchased', { method: 'DELETE' });
}
