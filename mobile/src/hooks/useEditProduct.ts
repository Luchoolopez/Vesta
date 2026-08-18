import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getPantryItem, updatePantryItem } from '@/api/pantry.api';
import { updateProduct } from '@/api/product.api';
import { queryKeys } from '@/api/queryKeys';
import type { NewProductInput } from './useCreateProduct';

/** Ítem de despensa a editar (trae producto y ubicación). */
export function usePantryItem(id: number | null) {
  return useQuery({
    queryKey: ['pantry-item', id],
    queryFn: () => getPantryItem(id as number),
    enabled: id !== null,
  });
}

/**
 * Guarda los cambios de un producto de la despensa. Toca dos recursos: el
 * producto (nombre/ubicación) y su stock (cantidad, mínimo, vencimiento).
 */
export function useEditProduct(pantryId: number | null, productId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      cantidad,
      cantidadMinima,
      fechaVencimiento,
      ...product
    }: NewProductInput) => {
      if (pantryId === null || productId === null) throw new Error('Falta el ítem a editar');
      await updateProduct(productId, product);
      return updatePantryItem(pantryId, { cantidad, cantidadMinima, fechaVencimiento });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['pantry'] });
      void queryClient.invalidateQueries({ queryKey: ['pantry-item', pantryId] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      // Cambiar de ubicación mueve el contador, y el mínimo puede disparar la
      // sugerencia automática de compra.
      void queryClient.invalidateQueries({ queryKey: queryKeys.locations });
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
    },
  });
}
