import { api } from './client';

export interface Location {
  id: number;
  householdId: number;
  nombre: string;
  /** Slug del ícono (fridge, pantry, freezer, produce, spices, other). */
  icono: string;
  orden: number;
  /** Cantidad de productos en esta ubicación (columna calculada del backend). */
  productCount: number;
}

export function listLocations() {
  return api<Location[]>('/locations');
}
