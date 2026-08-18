import { useQuery } from '@tanstack/react-query';
import { listLocations } from '@/api/location.api';
import { queryKeys } from '@/api/queryKeys';

/** Ubicaciones del hogar, con su contador de productos. */
export function useLocations() {
  return useQuery({
    queryKey: queryKeys.locations,
    queryFn: listLocations,
  });
}
