import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ProductForm, type ProductFormValues } from '@/components/product/ProductForm';
import { ScreenHeader } from '@/components/product/ScreenHeader';
import { Screen } from '@/components/ui';
import { useCreateProduct } from '@/hooks/useCreateProduct';
import { ApiError } from '@/api/client';

export default function NuevoProducto() {
  // Si se entra desde una ubicación filtrada, viene preseleccionada.
  const params = useLocalSearchParams<{ locationId?: string }>();
  const createProduct = useCreateProduct();
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (values: ProductFormValues) => {
    setError(null);
    try {
      await createProduct.mutateAsync(values);
      router.back();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos guardar el producto');
    }
  };

  return (
    <Screen edges={['top']}>
      <ScreenHeader title="Añadir producto" onBack={() => router.back()} />
      <ProductForm
        initialValues={{ locationId: params.locationId ? Number(params.locationId) : null }}
        submitLabel="Guardar producto"
        saving={createProduct.isPending}
        error={error}
        onSubmit={onSubmit}
      />
    </Screen>
  );
}
