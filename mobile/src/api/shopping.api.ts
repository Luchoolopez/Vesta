import { api } from './client';

export type OrigenItem = 'manual' | 'auto' | 'prediccion';
export type MotivoSugerencia = 'por_vencer' | 'stock_bajo';

export interface ShoppingLocation {
  id: number;
  nombre: string;
  icono: string;
}

export interface ShoppingProduct {
  id: number;
  nombre: string;
  unidad: string;
  location: ShoppingLocation | null;
  /** Stock actual del producto; null si todavía no está en la despensa. */
  pantryItem: { id: number; cantidad: number; cantidadMinima: number } | null;
}

export interface ShoppingItem {
  id: number;
  listId: number;
  nombre: string;
  cantidad: number;
  comprado: boolean;
  /** true si al comprarlo se sumó a la despensa. */
  repuesto: boolean;
  origen: OrigenItem;
  /** null cuando el ítem se cargó como texto libre. */
  product: ShoppingProduct | null;
  /** Ubicación propia de los ítems cargados a mano. */
  location: ShoppingLocation | null;
}

export interface ShoppingList {
  id: number;
  nombre: string;
  items: ShoppingItem[];
}

/**
 * Una sugerencia NO es un ítem: se calcula en el backend desde la despensa y no
 * tiene fila propia. Para comprarla hay que pasarla antes a una lista.
 */
export interface Sugerencia {
  productId: number;
  nombre: string;
  unidad: string;
  motivo: MotivoSugerencia;
  cantidadSugerida: number;
  cantidad: number;
  cantidadMinima: number;
  fechaVencimiento: string | null;
  location: ShoppingLocation | null;
}

// ===== Listas =====

export function listShoppingLists() {
  return api<ShoppingList[]>('/shopping/lists');
}

export function createShoppingList(nombre: string) {
  return api<ShoppingList>('/shopping/lists', { method: 'POST', body: { nombre } });
}

export function renameShoppingList(id: number, nombre: string) {
  return api<ShoppingList>(`/shopping/lists/${id}`, { method: 'PATCH', body: { nombre } });
}

export function removeShoppingList(id: number) {
  return api<void>(`/shopping/lists/${id}`, { method: 'DELETE' });
}

/** Borra de una lista todos sus ítems ya comprados. */
export function clearPurchased(listId: number) {
  return api<{ eliminados: number }>(`/shopping/lists/${listId}/purchased`, { method: 'DELETE' });
}

// ===== Ítems =====

export interface AddShoppingInput {
  nombre: string;
  locationId?: number | null;
  cantidad?: number;
}

export function addShoppingItem(listId: number, input: AddShoppingInput) {
  return api<ShoppingItem>(`/shopping/lists/${listId}/items`, { method: 'POST', body: input });
}

export function updateShoppingItem(id: number, input: { comprado?: boolean; cantidad?: number }) {
  return api<ShoppingItem>(`/shopping/items/${id}`, { method: 'PATCH', body: input });
}

/**
 * Confirma la compra: marca el ítem y, si `reponer`, suma lo comprado al stock.
 * El backend lo hace en una sola transacción.
 */
export function purchaseShoppingItem(id: number, input: { cantidad?: number; reponer: boolean }) {
  return api<ShoppingItem>(`/shopping/items/${id}/purchase`, { method: 'POST', body: input });
}

export function removeShoppingItem(id: number) {
  return api<void>(`/shopping/items/${id}`, { method: 'DELETE' });
}

// ===== Sugerencias =====

export function listSuggestions() {
  return api<Sugerencia[]>('/shopping/suggestions');
}

/** Pasa una sugerencia a una lista; recién ahí se puede tildar. */
export function copySuggestionToList(listId: number, productId: number, cantidad: number) {
  return api<ShoppingItem>(`/shopping/lists/${listId}/suggestions`, {
    method: 'POST',
    body: { productId, cantidad },
  });
}
