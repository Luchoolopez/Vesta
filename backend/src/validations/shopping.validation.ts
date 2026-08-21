import { z } from 'zod';

export const createListSchema = z.object({
  nombre: z.string().trim().min(1).max(80),
});

export const updateListSchema = z.object({
  nombre: z.string().trim().min(1).max(80),
});

export const addShoppingSchema = z
  .object({
    nombre: z.string().trim().min(1).max(120).optional(),
    productId: z.number().int().positive().nullable().optional(),
    locationId: z.number().int().positive().nullable().optional(),
    cantidad: z.number().min(0).default(1),
  })
  .refine((d) => !!d.nombre || !!d.productId, {
    message: 'Se requiere nombre o productId',
    path: ['nombre'],
  });

export const updateShoppingSchema = z.object({
  nombre: z.string().trim().min(1).max(120).optional(),
  cantidad: z.number().min(0).optional(),
  comprado: z.boolean().optional(),
});

/** Confirmación de compra: cuánto se compró realmente y si repone stock. */
export const purchaseSchema = z.object({
  cantidad: z.number().min(0).optional(),
  reponer: z.boolean(),
});

/** Pasar una sugerencia a una lista: qué producto y cuánto. */
export const copySuggestionSchema = z.object({
  productId: z.number().int().positive(),
  cantidad: z.number().min(0).default(1),
});

export type CreateListInput = z.infer<typeof createListSchema>;
export type UpdateListInput = z.infer<typeof updateListSchema>;
export type AddShoppingInput = z.infer<typeof addShoppingSchema>;
export type UpdateShoppingInput = z.infer<typeof updateShoppingSchema>;
export type PurchaseInput = z.infer<typeof purchaseSchema>;
export type CopySuggestionInput = z.infer<typeof copySuggestionSchema>;
