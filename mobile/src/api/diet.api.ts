import { api } from './client';

export type Sexo = 'masculino' | 'femenino' | 'otro';
export type Actividad = 'sedentaria' | 'ligera' | 'moderada' | 'intensa';
export type Objetivo = 'bajar' | 'mantener' | 'subir';
export type Momento = 'desayuno' | 'almuerzo' | 'merienda' | 'cena';

/** Lo que se completa en el cuestionario. */
export interface NutritionProfileInput {
  sexo: Sexo;
  edad: number;
  alturaCm: number;
  pesoKg: number;
  actividad: Actividad;
  objetivo: Objetivo;
  comidasPorDia: 3 | 4;
  /** Para cuántas personas se cocina (multiplica cantidades, no calorías). */
  porciones: number;
  noLeGustan: string[];
  restricciones: string[];
}

export interface NutritionProfile extends NutritionProfileInput {
  id: number;
  caloriasObjetivo: number;
  /** Cómo se llegó a las calorías (lo calcula el backend, no la IA). */
  calculo: {
    calorias: number;
    mantenimiento: number;
    proteinasG: number;
    imc: number;
    objetivoAplicado: Objetivo;
    /** Si se cambió el objetivo pedido (menor de edad, bajo peso), el porqué. */
    aviso: string | null;
  };
}

/** Comida en el calendario (sin ingredientes ni pasos: eso va en el detalle). */
export interface PlanMeal {
  id: number;
  /** 0 = lunes … 6 = domingo. */
  dia: number;
  momento: Momento;
  titulo: string;
  descripcion: string | null;
  calorias: number;
  proteinasG: number;
  carbohidratosG: number;
  grasasG: number;
  tiempoMinutos: number | null;
  completada: boolean;
  ingredientesTotal: number;
  ingredientesFaltantes: number;
}

export interface MealPlan {
  id: number;
  /** Lunes de la semana del plan (`YYYY-MM-DD`). */
  semanaInicio: string;
  caloriasObjetivo: number;
  /** Para cuántas personas se cocina. Las calorías son por persona. */
  porciones: number;
  /** false si el plan es de una semana que ya pasó. */
  vigente: boolean;
  /** Índice de hoy (0-6) si el plan es de esta semana. */
  hoy: number | null;
  /** Ingredientes distintos que faltan comprar para toda la semana. */
  faltantes: number;
  comidas: PlanMeal[];
}

export interface MealIngredient {
  nombre: string;
  cantidad: number;
  unidad: string;
  cantidadTexto: string;
  disponible: boolean;
}

/** Detalle de una comida: con ingredientes y, si ya se pidió, la receta. */
export interface MealDetail extends Omit<PlanMeal, 'ingredientesTotal' | 'ingredientesFaltantes'> {
  /** Las cantidades de `ingredientes` ya vienen para todas estas porciones. */
  porciones: number;
  ingredientes: MealIngredient[];
  /** null hasta que se pide la receta a la IA. */
  pasos: string[] | null;
}

export interface PlanFaltante {
  nombre: string;
  cantidadTexto: string;
  comidas: number;
  /** Ya está pendiente en alguna lista de compras. */
  enLista: boolean;
  /** Texto con el que se manda a la lista. */
  textoLista: string;
}

// ===== Perfil =====

/** null si la persona todavía no hizo el cuestionario. */
export function getNutritionProfile() {
  return api<NutritionProfile | null>('/diet/profile');
}

export function saveNutritionProfile(input: NutritionProfileInput) {
  return api<NutritionProfile>('/diet/profile', { method: 'PUT', body: input });
}

// ===== Plan =====

/** null si todavía no se generó ningún plan. */
export function getMealPlan() {
  return api<MealPlan | null>('/diet/plan');
}

/** Pide un plan nuevo a la IA. Tarda (puede ser más de 20 s) y está limitado por hora. */
export function generateMealPlan() {
  return api<MealPlan>('/diet/plan/generate', { method: 'POST' });
}

export function getPlanShopping() {
  return api<{ faltantes: PlanFaltante[]; porciones: number }>('/diet/plan/shopping');
}

export function addPlanShopping(listId: number, nombres: string[]) {
  return api<{ agregados: number; lista: { id: number; nombre: string } }>('/diet/plan/shopping', {
    method: 'POST',
    body: { listId, nombres },
  });
}

// ===== Comidas =====

export function getMeal(id: number) {
  return api<MealDetail>(`/diet/meals/${id}`);
}

/** Pide la receta (pasos) de una comida a la IA; si ya la tenía, la devuelve. */
export function generateMealSteps(id: number) {
  return api<MealDetail>(`/diet/meals/${id}/steps`, { method: 'POST' });
}

/** Qué se busca al cambiar una comida del plan. */
export type PreferenciaCambio = 'distinta' | 'rapida' | 'despensa';

/**
 * Reemplaza una comida por otra que propone la IA (mismo día, momento y
 * calorías). Vuelve sin receta: se pide de nuevo al abrirla.
 */
export function swapMeal(id: number, preferencia: PreferenciaCambio) {
  return api<MealDetail>(`/diet/meals/${id}/swap`, { method: 'POST', body: { preferencia } });
}

/** Qué pasó con la Alacena al marcar (o desmarcar) una comida. */
export interface MovimientoStock {
  accion: 'descontado' | 'devuelto' | 'ninguno';
  productos: { nombre: string; cantidadTexto: string }[];
  /** Están en la Alacena pero no se pudieron descontar solos (ej. cargados por paquete). */
  revisar: string[];
}

/**
 * Marca la comida como hecha (o lo deshace). Al marcarla, el backend descuenta
 * de la Alacena lo que usó la receta; al desmarcarla, lo devuelve.
 */
export function setMealDone(id: number, completada: boolean) {
  return api<MealDetail & { stock: MovimientoStock }>(`/diet/meals/${id}`, {
    method: 'PATCH',
    body: { completada },
  });
}

// ===== Seguimiento del peso =====

export interface WeightEntry {
  id: number;
  /** `YYYY-MM-DD`. */
  fecha: string;
  pesoKg: number;
}

export interface WeightSummary {
  /** Últimos 6 meses, del más viejo al más nuevo. */
  registros: WeightEntry[];
  actual: WeightEntry | null;
  /** El primer registro de todos. */
  inicial: { fecha: string; pesoKg: number } | null;
  /** Actual menos inicial (negativo = bajó). */
  cambioKg: number | null;
  imc: number | null;
  objetivo: Objetivo | null;
  /** Kg por semana en las últimas 4 semanas; null si no hay datos suficientes. */
  tendenciaSemanal: number | null;
  diasDesdeUltimo: number | null;
  /** Si el ritmo es demasiado rápido, el porqué. */
  aviso: string | null;
}

/** Al registrar o borrar puede cambiar el objetivo de calorías (depende del peso). */
export type WeightChange = WeightSummary & {
  objetivoCambio: { anterior: number; nuevo: number } | null;
};

export function getWeight() {
  return api<WeightSummary>('/diet/weight');
}

export function addWeight(pesoKg: number, fecha?: string) {
  return api<WeightChange>('/diet/weight', { method: 'POST', body: { pesoKg, fecha } });
}

export function removeWeight(id: number) {
  return api<WeightChange>(`/diet/weight/${id}`, { method: 'DELETE' });
}
