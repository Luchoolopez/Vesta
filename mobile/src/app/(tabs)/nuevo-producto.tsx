import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar } from 'lucide-react-native';
import { ScanButton } from '@/components/product/ScanButton';
import { ScreenHeader } from '@/components/product/ScreenHeader';
import { Button, Field, LocationIcon, Screen, Select, Stepper, Text } from '@/components/ui';
import { useLocations } from '@/hooks/useLocations';
import { useCreateProduct } from '@/hooks/useCreateProduct';
import { ApiError } from '@/api/client';
import { colors, fonts, fontSizes, sizes, spacing } from '@/theme';

/** Pasa "28/10/2026" a "2026-10-28", que es lo que espera el backend. */
function toIsoDate(input: string): string | null {
  const m = input.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  return `${yyyy}-${mm}-${dd}`;
}

/** Va poniendo las barras mientras se escribe. */
function maskDate(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean);
  return parts.join('/');
}

export default function NuevoProducto() {
  // Si se entra desde una ubicación concreta, viene preseleccionada.
  const params = useLocalSearchParams<{ locationId?: string }>();

  const locations = useLocations();
  const createProduct = useCreateProduct();

  const [nombre, setNombre] = useState('');
  const [locationId, setLocationId] = useState<number | null>(
    params.locationId ? Number(params.locationId) : null,
  );
  const [cantidad, setCantidad] = useState(1);
  const [cantidadMinima, setCantidadMinima] = useState(1);
  const [vencimiento, setVencimiento] = useState('');
  const [error, setError] = useState<string | null>(null);

  const fechaInvalida = vencimiento.length > 0 && toIsoDate(vencimiento) === null;
  const puedeGuardar = nombre.trim().length > 0 && !fechaInvalida && !createProduct.isPending;

  const onSave = async () => {
    setError(null);
    try {
      await createProduct.mutateAsync({
        nombre: nombre.trim(),
        locationId,
        cantidad,
        cantidadMinima,
        fechaVencimiento: vencimiento ? toIsoDate(vencimiento) : null,
      });
      router.back();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos guardar el producto');
    }
  };

  return (
    <Screen edges={['top']}>
      <ScreenHeader title="Añadir producto" onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={styles.form}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        <Field label="Nombre del producto">
          <TextInput
            style={styles.input}
            value={nombre}
            onChangeText={setNombre}
            placeholder="Leche deslactosada"
            placeholderTextColor={colors.textSubtle}
            autoFocus
          />
          <ScanButton onPress={() => setError('El escaneo de códigos todavía no está disponible')} />
        </Field>

        <Select
          label="Ubicación"
          value={locationId}
          onChange={setLocationId}
          placeholder="Elegir ubicación…"
          options={(locations.data ?? []).map((loc) => ({
            value: loc.id,
            label: loc.nombre,
            icon: <LocationIcon name={loc.icono} size={sizes.iconSm} />,
          }))}
        />

        <View style={styles.row}>
          <Field label="Cantidad actual" bare>
            <Stepper value={cantidad} onChange={setCantidad} />
          </Field>
          <Field label="Mínimo deseado" bare>
            <Stepper value={cantidadMinima} onChange={setCantidadMinima} />
          </Field>
        </View>

        <Field label="Fecha de caducidad (opcional)">
          <TextInput
            style={styles.input}
            value={vencimiento}
            onChangeText={(t) => setVencimiento(maskDate(t))}
            placeholder="DD/MM/AAAA"
            placeholderTextColor={colors.textSubtle}
            keyboardType="number-pad"
            maxLength={10}
          />
          <Calendar size={sizes.iconMd} color={colors.textMuted} />
        </Field>

        {fechaInvalida ? (
          <Text variant="caption" color={colors.accent}>
            Fecha incompleta o inválida (DD/MM/AAAA)
          </Text>
        ) : null}

        {error ? (
          <Text variant="caption" color={colors.accent}>
            {error}
          </Text>
        ) : null}

        <View style={styles.cta}>
          <Button
            title="Guardar producto"
            onPress={onSave}
            loading={createProduct.isPending}
            disabled={!puedeGuardar}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: {
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.xl,
    paddingBottom: spacing['5xl'],
    gap: spacing['4xl'],
  },
  input: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.base,
    color: colors.text,
    paddingVertical: 0,
  },
  row: {
    flexDirection: 'row',
    gap: spacing['3xl'],
  },
  cta: {
    paddingTop: spacing.xl,
  },
});
