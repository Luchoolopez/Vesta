import { z } from 'zod';

const fechaVencimiento = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (YYYY-MM-DD)')
  .nullable()
  .optional();

/** Agregar un producto (ya existente) a la despensa. */
export const addPantrySchema = z.object({
  productId: z.number().int().positive(),
  cantidad: z.number().min(0).default(0),
  cantidadMinima: z.number().min(0).default(0),
  fechaVencimiento,
});

/** Editar campos del stock. */
export const updatePantrySchema = z.object({
  cantidad: z.number().min(0).optional(),
  cantidadMinima: z.number().min(0).optional(),
  fechaVencimiento,
});

/** Ajuste incremental de cantidad (+1, -1, etc.). */
export const adjustPantrySchema = z.object({
  delta: z.number().refine((n) => n !== 0, 'delta no puede ser 0'),
});

/** Query de listado: paginación + búsqueda + filtros. */
export const listPantryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  belowMin: z.enum(['true', 'false']).optional(),
});

export type AddPantryInput = z.infer<typeof addPantrySchema>;
export type UpdatePantryInput = z.infer<typeof updatePantrySchema>;
export type AdjustPantryInput = z.infer<typeof adjustPantrySchema>;
export type ListPantryQuery = z.infer<typeof listPantryQuerySchema>;
