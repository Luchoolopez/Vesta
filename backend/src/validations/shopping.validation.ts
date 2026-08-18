import { z } from 'zod';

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

export type AddShoppingInput = z.infer<typeof addShoppingSchema>;
export type UpdateShoppingInput = z.infer<typeof updateShoppingSchema>;
export type PurchaseInput = z.infer<typeof purchaseSchema>;
