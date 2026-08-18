import { z } from 'zod';
import { DIFICULTADES } from '../models/Recipe.model.js';

/** Forma esperada de cada receta que devuelve la IA. */
export const recipeSchema = z.object({
  titulo: z.string().min(1).max(200),
  ingredientes: z.array(z.string().min(1)).min(1),
  pasos: z.array(z.string().min(1)).min(1),
  /** Minutos de preparación; se acota para descartar valores absurdos. */
  tiempoMinutos: z.number().int().min(1).max(600),
  dificultad: z.enum(DIFICULTADES),
  porciones: z.number().int().min(1).max(20),
});

/** Respuesta completa esperada de Gemini (validada antes de mostrar). */
export const recipesResponseSchema = z.object({
  recetas: z.array(recipeSchema).min(1).max(6),
});

export type RecipeDTO = z.infer<typeof recipeSchema>;
