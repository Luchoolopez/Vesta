import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createProduct, type CreateProductInput } from '@/api/product.api';
import { addPantryItem } from '@/api/pantry.api';
import { queryKeys } from '@/api/queryKeys';

export interface NewProductInput extends CreateProductInput {
  cantidad: number;
  cantidadMinima: number;
  fechaVencimiento?: string | null;
}

/**
 * Alta de producto: lo crea en el catálogo y lo suma a la despensa con su
 * stock inicial. Son dos endpoints, así que se encadenan acá.
 */
export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ cantidad, cantidadMinima, fechaVencimiento, ...product }: NewProductInput) => {
      const created = await createProduct(product);
      return addPantryItem({
        productId: created.id,
        cantidad,
        cantidadMinima,
        fechaVencimiento: fechaVencimiento ?? null,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['pantry'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      // El contador de cada ubicación cambia, y el backend pudo sugerir compra.
      void queryClient.invalidateQueries({ queryKey: queryKeys.locations });
      void queryClient.invalidateQueries({ queryKey: queryKeys.shopping });
    },
  });
}
