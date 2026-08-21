import { z } from 'zod';
import { UNIDADES } from '../models/Product.model.js';

/** Cuántas fotos se aceptan por recibo (tickets largos se fotografían por partes). */
export const MAX_IMAGENES = 5;

/**
 * Tope por imagen ya en base64 (~4 MB de foto). La app las achica antes de
 * mandarlas, así que en la práctica rondan los 400 KB; esto es el techo duro.
 */
const MAX_BASE64 = 6 * 1024 * 1024;

export const scanReceiptSchema = z.object({
  imagenes: z
    .array(z.string().min(100, 'Imagen vacía').max(MAX_BASE64, 'La foto es demasiado grande'))
    .min(1, 'Mandá al menos una foto del recibo')
    .max(MAX_IMAGENES, `Máximo ${MAX_IMAGENES} fotos por recibo`),
});

/**
 * Lo que responde Gemini. Es deliberadamente tolerante: si el modelo devuelve
 * la cantidad como string o una unidad que no manejamos, se normaliza en vez de
 * tirar toda la lectura a la basura.
 */
export const receiptResponseSchema = z.object({
  productos: z
    .array(
      z.object({
        nombre: z.string().trim().min(1).max(120),
        cantidad: z.coerce.number().positive().max(999).catch(1),
        unidad: z.string().trim().toLowerCase().catch('unidad'),
      }),
    )
    .max(80),
});

export type ReceiptItemDTO = z.infer<typeof receiptResponseSchema>['productos'][number];

/** Un ítem ya revisado por la persona, listo para impactar en la despensa. */
export const confirmItemSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(120),
  cantidad: z.coerce.number().positive('La cantidad debe ser mayor a 0').max(999),
  unidad: z.enum(UNIDADES),
  /** Si viene, es un producto que ya está en el catálogo del hogar. */
  productId: z.number().int().positive().nullable().optional(),
  /** Ubicación donde guardarlo. Si el producto ya existe, se le actualiza. */
  locationId: z.number().int().positive().nullable().optional(),
  /** `YYYY-MM-DD` o null. Se aplica al ítem de despensa. */
  fechaVencimiento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe ser YYYY-MM-DD')
    .nullable()
    .optional(),
});

export const confirmReceiptSchema = z.object({
  items: z
    .array(confirmItemSchema)
    .min(1, 'No hay productos para confirmar')
    .max(80, 'Demasiados productos en un solo recibo'),
});

export type ScanReceiptInput = z.infer<typeof scanReceiptSchema>;
export type ConfirmItemInput = z.infer<typeof confirmItemSchema>;
export type ConfirmReceiptInput = z.infer<typeof confirmReceiptSchema>;
