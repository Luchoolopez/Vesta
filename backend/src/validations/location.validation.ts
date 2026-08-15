import { z } from 'zod';
import { ICONOS_UBICACION } from '../models/Location.model.js';

export const createLocationSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(80),
  icono: z.enum(ICONOS_UBICACION).optional(),
  orden: z.number().int().min(0).optional(),
});

export const updateLocationSchema = createLocationSchema.partial();

export type CreateLocationInput = z.infer<typeof createLocationSchema>;
export type UpdateLocationInput = z.infer<typeof updateLocationSchema>;
