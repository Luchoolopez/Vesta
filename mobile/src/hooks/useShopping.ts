import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addShoppingItem,
  clearPurchased,
  copySuggestionToList,
  createShoppingList,
  listShoppingLists,
  listSuggestions,
  purchaseShoppingItem,
  removeShoppingItem,
  removeShoppingList,
  renameShoppingList,
  updateShoppingItem,
  type AddShoppingInput,
} from '@/api/shopping.api';
import { queryKeys } from '@/api/queryKeys';

/**
 * Todo lo de compras cuelga de `['shopping']`, así que una sola invalidación
 * refresca listas y sugerencias a la vez. Importa: casi toda acción sobre una
 * lista puede cambiar las sugerencias (que se calculan en el backend).
 */
function useShoppingMutation<TArgs, TResult>(
  mutationFn: (args: TArgs) => Promise<TResult>,
  alsoInvalidate: readonly (readonly string[])[] = [],
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
      for (const key of alsoInvalidate) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
}

export function useShoppingLists() {
  return useQuery({
    queryKey: queryKeys.shoppingLists,
    queryFn: listShoppingLists,
  });
}

export function useSuggestions() {
  return useQuery({
    queryKey: queryKeys.suggestions,
    queryFn: listSuggestions,
  });
}

// ===== Listas =====

export function useCreateList() {
  return useShoppingMutation((nombre: string) => createShoppingList(nombre));
}

export function useRenameList() {
  return useShoppingMutation(({ id, nombre }: { id: number; nombre: string }) =>
    renameShoppingList(id, nombre),
  );
}

export function useRemoveList() {
  return useShoppingMutation((id: number) => removeShoppingList(id));
}

export function useClearPurchased() {
  return useShoppingMutation((listId: number) => clearPurchased(listId));
}

// ===== Ítems =====

export function useAddShoppingItem() {
  return useShoppingMutation(({ listId, ...input }: AddShoppingInput & { listId: number }) =>
    addShoppingItem(listId, input),
  );
}

/** Marca (o desmarca) un ítem como comprado. */
export function useToggleShoppingItem() {
  return useShoppingMutation(({ id, comprado }: { id: number; comprado: boolean }) =>
    updateShoppingItem(id, { comprado }),
  );
}

/**
 * Confirma la compra. Refresca también despensa y ubicaciones porque el stock
 * y los contadores cambian al reponer.
 */
export function usePurchaseShoppingItem() {
  return useShoppingMutation(
    ({ id, cantidad, reponer }: { id: number; cantidad?: number; reponer: boolean }) =>
      purchaseShoppingItem(id, { cantidad, reponer }),
    [['pantry'], queryKeys.locations],
  );
}

export function useRemoveShoppingItem() {
  return useShoppingMutation((id: number) => removeShoppingItem(id));
}

// ===== Sugerencias =====

/** Pasa una sugerencia a una lista: deja de sugerirse y aparece como ítem. */
export function useCopySuggestion() {
  return useShoppingMutation(
    ({ listId, productId, cantidad }: { listId: number; productId: number; cantidad: number }) =>
      copySuggestionToList(listId, productId, cantidad),
  );
}
