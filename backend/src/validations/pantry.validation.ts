import { z } from 'zod';
import { UNIDADES } from '../models/Product.model.js';
import { ICONOS_UBICACION } from '../models/Location.model.js';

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

/**
 * Alta de varios productos de una vez (ej. el paso "¿Qué tenés en casa?" del
 * registro). La ubicación va por tipo (`fridge`, `pantry`…) y no por id: quien
 * llama no tiene por qué conocer los ids de las ubicaciones del hogar.
 */
export const bulkPantrySchema = z.object({
  items: z
    .array(
      z.object({
        nombre: z.string().trim().min(1).max(120),
        cantidad: z.number().positive().max(999).default(1),
        unidad: z.enum(UNIDADES).default('unidad'),
        ubicacion: z.enum(ICONOS_UBICACION).optional(),
      }),
    )
    .min(1)
    .max(60),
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
  locationId: z.coerce.number().int().positive().optional(),
  belowMin: z.enum(['true', 'false']).optional(),
});

export type AddPantryInput = z.infer<typeof addPantrySchema>;
export type UpdatePantryInput = z.infer<typeof updatePantrySchema>;
export type AdjustPantryInput = z.infer<typeof adjustPantrySchema>;
export type ListPantryQuery = z.infer<typeof listPantryQuerySchema>;
export type BulkPantryInput = z.infer<typeof bulkPantrySchema>;
