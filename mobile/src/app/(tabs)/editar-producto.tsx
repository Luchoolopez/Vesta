import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ProductForm, type ProductFormValues } from '@/components/product/ProductForm';
import { ScreenHeader } from '@/components/product/ScreenHeader';
import { Screen, Text } from '@/components/ui';
import { usePantryItem, useEditProduct } from '@/hooks/useEditProduct';
import { ApiError } from '@/api/client';
import { colors, spacing } from '@/theme';

/** Edición de un producto de la despensa: mismo formulario que el alta, precargado. */
export default function EditarProducto() {
  const params = useLocalSearchParams<{ pantryId?: string }>();
  const pantryId = params.pantryId ? Number(params.pantryId) : null;

  const item = usePantryItem(pantryId);
  const editProduct = useEditProduct(pantryId, item.data?.product.id ?? null);
  const [error, setError] = useState<string | null>(null);

  // Misma razón que en el alta: la pantalla queda montada, así que se remonta el
  // formulario en cada foco para que muestre los datos del producto actual.
  const [formKey, setFormKey] = useState(0);
  useFocusEffect(
    useCallback(() => {
      setFormKey((k) => k + 1);
      setError(null);
    }, []),
  );

  const onSubmit = async (values: ProductFormValues) => {
    setError(null);
    try {
      await editProduct.mutateAsync(values);
      router.back();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos guardar los cambios');
    }
  };

  return (
    <Screen edges={['top']}>
      <ScreenHeader title="Editar producto" onBack={() => router.back()} />

      {item.isLoading ? (
        <ActivityIndicator color={colors.brand} style={styles.loader} />
      ) : item.data ? (
        <ProductForm
          // Los useState solo leen initialValues al montar: la key combina el
          // ítem y el foco para remontar al cambiar de producto o al reentrar.
          key={`${item.data.id}-${formKey}`}
          initialValues={{
            nombre: item.data.product.nombre,
            locationId: item.data.product.location?.id ?? null,
            cantidad: item.data.cantidad,
            cantidadMinima: item.data.cantidadMinima,
            fechaVencimiento: item.data.fechaVencimiento,
          }}
          submitLabel="Guardar cambios"
          saving={editProduct.isPending}
          error={error}
          onSubmit={onSubmit}
        />
      ) : (
        <View style={styles.center}>
          <Text variant="caption">No encontramos ese producto.</Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: {
    marginTop: spacing['5xl'],
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.screen,
  },
});
