import { z } from 'zod';
import { UNIDADES } from '../models/Product.model.js';

export const createProductSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(120),
  unidad: z.enum(UNIDADES).default('unidad'),
  categoryId: z.number().int().positive().nullable().optional(),
  barcode: z.string().trim().min(3).max(64).nullable().optional(),
  imagenUrl: z.string().url().max(500).nullable().optional(),
});

export const updateProductSchema = createProductSchema.partial();

/** Query de listado: paginación + búsqueda + filtro por categoría. */
export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
