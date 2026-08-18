import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addShoppingItem,
  clearPurchased,
  listShopping,
  purchaseShoppingItem,
  removeShoppingItem,
  updateShoppingItem,
  type AddShoppingInput,
} from '@/api/shopping.api';
import { queryKeys } from '@/api/queryKeys';

export function useShopping() {
  return useQuery({
    queryKey: queryKeys.shopping,
    queryFn: listShopping,
  });
}

/** Suma a la lista algo que no salió de la despensa. */
export function useAddShoppingItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: AddShoppingInput) => addShoppingItem(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
    },
  });
}

/** Marca (o desmarca) un ítem como comprado. */
export function useToggleShoppingItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, comprado }: { id: number; comprado: boolean }) =>
      updateShoppingItem(id, { comprado }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
    },
  });
}

/**
 * Confirma la compra. Refresca también despensa y ubicaciones porque el stock
 * y los contadores cambian al reponer.
 */
export function usePurchaseShoppingItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, cantidad, reponer }: { id: number; cantidad?: number; reponer: boolean }) =>
      purchaseShoppingItem(id, { cantidad, reponer }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
      void queryClient.invalidateQueries({ queryKey: ['pantry'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.locations });
    },
  });
}

/** Vacía los comprados de la lista. */
export function useClearPurchased() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: clearPurchased,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
    },
  });
}

export function useRemoveShoppingItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => removeShoppingItem(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
    },
  });
}
