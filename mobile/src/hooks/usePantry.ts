import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adjustPantry, listPantry, type PantryFilters } from '@/api/pantry.api';
import { queryKeys } from '@/api/queryKeys';

/** Stock del hogar, con búsqueda y filtro por ubicación. */
export function usePantry(filters: PantryFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.pantry(filters as Record<string, unknown>),
    queryFn: () => listPantry(filters),
    enabled,
  });
}

/**
 * Ajusta el stock (+1 / −1). Al terminar refresca despensa, ubicaciones (por el
 * contador) y la lista de compras, que el backend puede haber modificado con la
 * sugerencia automática.
 */
export function useAdjustPantry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, delta }: { id: number; delta: number }) => adjustPantry(id, delta),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['pantry'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.locations });
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
    },
  });
}
