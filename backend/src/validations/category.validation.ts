import { z } from 'zod';

export const createCategorySchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(80),
  orden: z.number().int().min(0).optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
