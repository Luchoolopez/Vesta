import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addPantryBulk, listPantry, type BulkPantryItem, type PantryFilters } from '@/api/pantry.api';
import { queryKeys } from '@/api/queryKeys';

/** Stock del hogar, con búsqueda y filtro por ubicación. */
export function usePantry(filters: PantryFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.pantry(filters as Record<string, unknown>),
    queryFn: () => listPantry(filters),
    enabled,
  });
}

/** Alta rápida de varios productos a la vez. */
export function useAddPantryBulk() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items: BulkPantryItem[]) => addPantryBulk(items),
    onSuccess: () => {
      // Igual que al confirmar un recibo: cambia todo lo que depende de la despensa.
      void queryClient.invalidateQueries({ queryKey: ['pantry'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.locations });
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
      void queryClient.invalidateQueries({ queryKey: queryKeys.alerts });
      void queryClient.invalidateQueries({ queryKey: ['diet'] });
    },
  });
}
