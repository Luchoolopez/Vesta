import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addPlanShopping,
  addWeight,
  getWeight,
  removeWeight,
  swapMeal,
  type PreferenciaCambio,
  generateMealPlan,
  generateMealSteps,
  getMeal,
  getMealPlan,
  getNutritionProfile,
  getPlanShopping,
  saveNutritionProfile,
  setMealDone,
  type MealDetail,
  type MealPlan,
  type NutritionProfileInput,
} from '@/api/diet.api';
import { queryKeys } from '@/api/queryKeys';

/** Perfil nutricional; `data === null` = todavía no hizo el cuestionario. */
export function useNutritionProfile() {
  return useQuery({
    queryKey: queryKeys.dietProfile,
    queryFn: getNutritionProfile,
  });
}

export function useSaveNutritionProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NutritionProfileInput) => saveNutritionProfile(input),
    onSuccess: (perfil) => {
      queryClient.setQueryData(queryKeys.dietProfile, perfil);
    },
  });
}

/** Plan semanal; `data === null` = todavía no se generó. */
export function useMealPlan() {
  return useQuery({
    queryKey: queryKeys.dietPlan,
    queryFn: getMealPlan,
  });
}

/**
 * Genera un plan nuevo con la IA.
 *
 * `retry: false` a propósito (igual que en recetas): es caro, está limitado
 * por hora y un reintento automático gastaría cuota sin que nadie lo pida.
 */
export function useGenerateMealPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: generateMealPlan,
    retry: false,
    onSuccess: (plan) => {
      queryClient.setQueryData(queryKeys.dietPlan, plan);
      // Las comidas viejas ya no existen.
      void queryClient.invalidateQueries({ queryKey: ['diet', 'meal'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dietShopping });
    },
  });
}

/** Lo que falta comprar para cumplir el plan. */
export function usePlanShopping(enabled = true) {
  return useQuery({
    queryKey: queryKeys.dietShopping,
    queryFn: getPlanShopping,
    enabled,
  });
}

export function useAddPlanShopping() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ listId, nombres }: { listId: number; nombres: string[] }) =>
      addPlanShopping(listId, nombres),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.dietShopping });
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
    },
  });
}

/** Detalle de una comida del plan. */
export function useMeal(id: number | null) {
  return useQuery({
    queryKey: queryKeys.dietMeal(id),
    queryFn: () => getMeal(id as number),
    enabled: id !== null,
  });
}

/** Pide la receta de una comida (solo la primera vez gasta IA). */
export function useGenerateMealSteps() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => generateMealSteps(id),
    retry: false,
    onSuccess: (comida) => {
      queryClient.setQueryData(queryKeys.dietMeal(comida.id), comida);
    },
  });
}

/**
 * Marca una comida como hecha. Es optimista: el tilde tiene que responder al
 * instante, no después de ida y vuelta al servidor.
 */
export function useToggleMeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, completada }: { id: number; completada: boolean }) =>
      setMealDone(id, completada),
    onMutate: async ({ id, completada }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.dietPlan });
      const anterior = queryClient.getQueryData<MealPlan | null>(queryKeys.dietPlan);

      queryClient.setQueryData<MealPlan | null>(queryKeys.dietPlan, (plan) =>
        plan
          ? {
              ...plan,
              comidas: plan.comidas.map((c) => (c.id === id ? { ...c, completada } : c)),
            }
          : plan,
      );
      queryClient.setQueryData<MealDetail>(queryKeys.dietMeal(id), (comida) =>
        comida ? { ...comida, completada } : comida,
      );

      return { anterior };
    },
    onSuccess: (comida) => {
      const { stock, ...detalle } = comida;
      queryClient.setQueryData(queryKeys.dietMeal(comida.id), detalle);
      if (stock.accion === 'ninguno') return;
      // Cambió la Alacena: todo lo que depende del stock se vuelve a pedir,
      // incluidos los "faltan X ingredientes" del plan.
      void queryClient.invalidateQueries({ queryKey: ['pantry'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.locations });
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
      void queryClient.invalidateQueries({ queryKey: queryKeys.alerts });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dietPlan });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dietShopping });
    },
    onError: (_err, { id, completada }, ctx) => {
      if (ctx?.anterior !== undefined) queryClient.setQueryData(queryKeys.dietPlan, ctx.anterior);
      queryClient.setQueryData<MealDetail>(queryKeys.dietMeal(id), (comida) =>
        comida ? { ...comida, completada: !completada } : comida,
      );
    },
  });
}

// ===== Peso =====

export function useWeight() {
  return useQuery({ queryKey: queryKeys.dietWeight, queryFn: getWeight });
}

/** Al cambiar el peso cambia el perfil (y quizá las calorías objetivo). */
function useWeightMutation<T>(fn: (arg: T) => ReturnType<typeof addWeight>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r) => {
      const { objetivoCambio: _cambio, ...resumen } = r;
      queryClient.setQueryData(queryKeys.dietWeight, resumen);
      void queryClient.invalidateQueries({ queryKey: queryKeys.dietProfile });
    },
  });
}

export function useAddWeight() {
  return useWeightMutation(({ pesoKg, fecha }: { pesoKg: number; fecha?: string }) =>
    addWeight(pesoKg, fecha),
  );
}

export function useRemoveWeight() {
  return useWeightMutation((id: number) => removeWeight(id));
}

/**
 * Cambia una comida por otra. Es un pedido a la IA (tarda unos segundos) y está
 * limitado por hora, así que no se reintenta solo.
 */
export function useSwapMeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, preferencia }: { id: number; preferencia: PreferenciaCambio }) =>
      swapMeal(id, preferencia),
    retry: false,
    onSuccess: (comida) => {
      queryClient.setQueryData(queryKeys.dietMeal(comida.id), comida);
      // Cambian el título en el calendario y los ingredientes que faltan comprar.
      void queryClient.invalidateQueries({ queryKey: queryKeys.dietPlan });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dietShopping });
    },
  });
}
