import { api } from './client';

/** Unidades que acepta el backend (ver UNIDADES en Product.model.ts). */
export const UNIDADES = [
  'unidad',
  'paquete',
  'lata',
  'kg',
  'g',
  'litro',
  'ml',
  'botella',
  'caja',
  'docena',
] as const;
export type Unidad = (typeof UNIDADES)[number];

export interface Product {
  id: number;
  nombre: string;
  unidad: Unidad;
  locationId: number | null;
  barcode: string | null;
  imagenUrl: string | null;
}

export interface CreateProductInput {
  nombre: string;
  unidad?: Unidad;
  locationId?: number | null;
  barcode?: string | null;
}

export function createProduct(input: CreateProductInput) {
  return api<Product>('/products', { method: 'POST', body: input });
}

export function updateProduct(id: number, input: Partial<CreateProductInput>) {
  return api<Product>(`/products/${id}`, { method: 'PATCH', body: input });
}
