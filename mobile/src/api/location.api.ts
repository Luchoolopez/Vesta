import { api } from './client';

/** Slugs de ícono que acepta el backend (ICONOS_UBICACION). */
export const ICONOS = ['fridge', 'pantry', 'freezer', 'produce', 'spices', 'other'] as const;
export type IconoUbicacion = (typeof ICONOS)[number];

export interface Location {
  id: number;
  householdId: number;
  nombre: string;
  icono: IconoUbicacion;
  orden: number;
  /** Cantidad de productos en esta ubicación (columna calculada del backend). */
  productCount: number;
}

export function listLocations() {
  return api<Location[]>('/locations');
}

export interface LocationInput {
  nombre: string;
  icono?: IconoUbicacion;
}

export function createLocation(input: LocationInput) {
  return api<Location>('/locations', { method: 'POST', body: input });
}

export function updateLocation(id: number, input: Partial<LocationInput>) {
  return api<Location>(`/locations/${id}`, { method: 'PATCH', body: input });
}

export function deleteLocation(id: number) {
  return api<void>(`/locations/${id}`, { method: 'DELETE' });
}
