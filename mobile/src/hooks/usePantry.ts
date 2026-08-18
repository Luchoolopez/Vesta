import { useQuery } from '@tanstack/react-query';
import { listPantry, type PantryFilters } from '@/api/pantry.api';
import { queryKeys } from '@/api/queryKeys';

/** Stock del hogar, con búsqueda y filtro por ubicación. */
export function usePantry(filters: PantryFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.pantry(filters as Record<string, unknown>),
    queryFn: () => listPantry(filters),
    enabled,
  });
}
