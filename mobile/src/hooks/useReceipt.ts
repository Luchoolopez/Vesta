import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as receiptApi from '@/api/receipt.api';
import type { ItemDetectado } from '@/api/receipt.api';
import { queryKeys } from '@/api/queryKeys';

/**
 * Lo que leyó la IA vive en el cache de React Query en vez de viajar por params
 * de ruta: son objetos, y expo-router solo pasa strings. Además así la pantalla
 * de confirmación puede editarlo sin devolver nada hacia atrás.
 */
export function useReceiptDraft() {
  const queryClient = useQueryClient();

  return {
    get: () => queryClient.getQueryData<ItemDetectado[]>(queryKeys.receiptDraft) ?? [],
    set: (items: ItemDetectado[]) => queryClient.setQueryData(queryKeys.receiptDraft, items),
    clear: () => queryClient.removeQueries({ queryKey: queryKeys.receiptDraft }),
  };
}

export function useScanReceipt() {
  const draft = useReceiptDraft();

  return useMutation({
    mutationFn: (imagenes: string[]) => receiptApi.scanReceipt(imagenes),
    onSuccess: (res) => draft.set(res.items),
  });
}

export function useConfirmReceipt() {
  const queryClient = useQueryClient();
  const draft = useReceiptDraft();

  return useMutation({
    mutationFn: (items: ItemDetectado[]) => receiptApi.confirmReceipt(items),
    onSuccess: () => {
      draft.clear();
      // Un recibo puede crear productos, mover stock y sacar cosas de la lista
      // automática, así que se invalida todo lo que depende de la despensa.
      void queryClient.invalidateQueries({ queryKey: ['pantry'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.locations });
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
      void queryClient.invalidateQueries({ queryKey: queryKeys.alerts });
    },
  });
}
