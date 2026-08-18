import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listRecipes, suggestRecipes } from '@/api/recipe.api';
import { queryKeys } from '@/api/queryKeys';

/** Recetas ya guardadas del hogar. */
export function useRecipes() {
  return useQuery({
    queryKey: queryKeys.recipes,
    queryFn: listRecipes,
  });
}

/**
 * Pide recetas nuevas a la IA.
 *
 * `retry: false` a propósito: la llamada es cara y está limitada por hora, así
 * que un reintento automático gastaría cuota sin que el usuario lo pida.
 */
export function useSuggestRecipes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: suggestRecipes,
    retry: false,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.recipes });
    },
  });
}
