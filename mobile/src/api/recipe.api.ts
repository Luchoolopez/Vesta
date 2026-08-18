import { api } from './client';

export type Dificultad = 'Fácil' | 'Media' | 'Difícil';

export interface Recipe {
  id: number;
  titulo: string;
  ingredientes: string[];
  pasos: string[];
  tiempoMinutos: number | null;
  dificultad: Dificultad | null;
  porciones: number | null;
  generadaPorIa: boolean;
  /** Cuántos de sus ingredientes hay hoy en la despensa (lo calcula el backend). */
  ingredientesDisponibles: number;
  /** Estado de cada ingrediente, para el detalle. */
  ingredientesDetalle: { nombre: string; disponible: boolean }[];
}

export function getRecipe(id: number) {
  return api<Recipe>(`/recipes/${id}`);
}

export function listRecipes() {
  return api<Recipe[]>('/recipes');
}

/** Pide recetas nuevas a la IA. Tarda unos segundos y está limitado por hora. */
export function suggestRecipes() {
  return api<Recipe[]>('/recipes/suggest', { method: 'POST' });
}
