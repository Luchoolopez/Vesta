import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createLocation,
  deleteLocation,
  listLocations,
  updateLocation,
  type LocationInput,
} from '@/api/location.api';
import { queryKeys } from '@/api/queryKeys';

/** Ubicaciones del hogar, con su contador de productos. */
export function useLocations() {
  return useQuery({
    queryKey: queryKeys.locations,
    queryFn: listLocations,
  });
}

/**
 * Alta, renombrado y borrado de ubicaciones.
 * Al borrar una, sus productos quedan sin ubicación (el backend usa SET NULL),
 * así que también se refresca la despensa.
 */
function useLocationMutation<TArgs>(fn: (args: TArgs) => Promise<unknown>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.locations });
      void queryClient.invalidateQueries({ queryKey: ['pantry'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useCreateLocation() {
  return useLocationMutation((input: LocationInput) => createLocation(input));
}

export function useUpdateLocation() {
  return useLocationMutation(({ id, ...input }: LocationInput & { id: number }) =>
    updateLocation(id, input),
  );
}

export function useDeleteLocation() {
  return useLocationMutation((id: number) => deleteLocation(id));
}
