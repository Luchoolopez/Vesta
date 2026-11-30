import { z } from 'zod';
import { ACTIVIDADES, OBJETIVOS, SEXOS } from '../models/NutritionProfile.model.js';
import { MOMENTOS } from '../models/MealPlanMeal.model.js';

/** Texto corto de las listas de preferencias (chips o texto libre). */
const preferencia = z.string().trim().min(1).max(60);

/** Lo que completa la persona en el cuestionario. */
export const nutritionProfileSchema = z.object({
  sexo: z.enum(SEXOS),
  edad: z.number().int().min(14, 'La edad mínima es 14 años').max(100),
  alturaCm: z.number().int().min(120).max(230),
  pesoKg: z.number().min(30).max(300),
  actividad: z.enum(ACTIVIDADES),
  objetivo: z.enum(OBJETIVOS),
  comidasPorDia: z.union([z.literal(3), z.literal(4)]),
  /** Para cuántas personas se cocina. */
  porciones: z.number().int().min(1).max(10).default(1),
  noLeGustan: z.array(preferencia).max(40).default([]),
  restricciones: z.array(preferencia).max(20).default([]),
});
/** Lo que llega (antes de los defaults de Zod): `porciones` es opcional. */
export type NutritionProfileInput = z.input<typeof nutritionProfileSchema>;

/** Registrar el peso de un día (por defecto, hoy). */
export const weightLogSchema = z.object({
  pesoKg: z.number().min(30).max(300),
  fecha: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe ser YYYY-MM-DD')
    .optional(),
});
export type WeightLogInput = z.infer<typeof weightLogSchema>;

/** Qué se busca al cambiar una comida del plan. */
export const PREFERENCIAS_CAMBIO = ['distinta', 'rapida', 'despensa'] as const;
export type PreferenciaCambio = (typeof PREFERENCIAS_CAMBIO)[number];

export const swapMealSchema = z.object({
  preferencia: z.enum(PREFERENCIAS_CAMBIO).default('distinta'),
});
export type SwapMealInput = z.input<typeof swapMealSchema>;

/** Seguimiento: marcar una comida como hecha (o deshacerlo). */
export const updateMealSchema = z.object({
  completada: z.boolean(),
});
export type UpdateMealInput = z.infer<typeof updateMealSchema>;

/** Pasar a una lista de compras los ingredientes que faltan para el plan. */
export const addPlanShoppingSchema = z.object({
  listId: z.number().int().positive(),
  nombres: z.array(z.string().trim().min(1).max(120)).min(1).max(100),
});
export type AddPlanShoppingInput = z.infer<typeof addPlanShoppingSchema>;

// ===== Respuestas de la IA =====

/** Unidades que se le permiten a la IA, para poder sumar cantidades en la semana. */
export const UNIDADES_PLAN = ['g', 'ml', 'unidad', 'cda', 'cdita', 'taza'] as const;

/** "atún en lata" → "Atún en lata": la IA a veces devuelve todo en minúscula. */
const conMayuscula = (texto: string) => texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);

const ingredientePlanSchema = z.object({
  nombre: z.string().trim().min(1).max(120).transform(conMayuscula),
  cantidad: z.number().positive().max(5000),
  // Si la IA inventa otra unidad no se descarta el plan entero: cae a "unidad".
  unidad: z.string().transform((u) => {
    const limpia = u.trim().toLowerCase();
    return (UNIDADES_PLAN as readonly string[]).includes(limpia) ? limpia : 'unidad';
  }),
});

export const mealAiSchema = z.object({
  dia: z.number().int().min(0).max(6),
  momento: z.enum(MOMENTOS),
  titulo: z.string().trim().min(1).max(200),
  descripcion: z.string().trim().max(300).optional(),
  ingredientes: z.array(ingredientePlanSchema).min(1).max(20),
  calorias: z.number().min(30).max(3000).transform(Math.round),
  proteinasG: z.number().min(0).max(300).transform(Math.round),
  carbohidratosG: z.number().min(0).max(500).transform(Math.round),
  grasasG: z.number().min(0).max(300).transform(Math.round),
  tiempoMinutos: z.number().int().min(1).max(240),
});
export type MealAiDTO = z.infer<typeof mealAiSchema>;

/** Respuesta de una tanda de días del plan (sin pasos: se piden aparte). */
export const mealPlanResponseSchema = z.object({
  comidas: z.array(mealAiSchema).min(1).max(28),
});

/** Pasos de UNA comida, pedidos cuando la persona la abre. */
export const mealStepsResponseSchema = z.object({
  pasos: z.array(z.string().trim().min(1).max(400)).min(1).max(12),
});
