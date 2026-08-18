import { useQuery } from '@tanstack/react-query';
import { getHousehold } from '@/api/auth.api';
import { queryKeys } from '@/api/queryKeys';

/** Datos del hogar (nombre y miembros). */
export function useHousehold() {
  return useQuery({
    queryKey: queryKeys.household,
    queryFn: getHousehold,
  });
}
