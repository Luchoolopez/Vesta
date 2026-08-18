import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Calendar } from 'lucide-react-native';
import { ScanButton } from './ScanButton';
import { Button, Field, LocationIcon, Select, Stepper, Text } from '@/components/ui';
import { useLocations } from '@/hooks/useLocations';
import { colors, fonts, fontSizes, sizes, spacing } from '@/theme';

export interface ProductFormValues {
  nombre: string;
  locationId: number | null;
  cantidad: number;
  cantidadMinima: number;
  /** YYYY-MM-DD o null. */
  fechaVencimiento: string | null;
}

export type ProductFormProps = {
  initialValues?: Partial<ProductFormValues>;
  submitLabel: string;
  saving?: boolean;
  error?: string | null;
  onSubmit: (values: ProductFormValues) => void;
};

/** Pasa "28/10/2026" a "2026-10-28", que es lo que espera el backend. */
function toIsoDate(input: string): string | null {
  const m = input.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  return `${yyyy}-${mm}-${dd}`;
}

/** Pasa "2026-10-28" a "28/10/2026" para mostrarlo en el campo. */
function fromIsoDate(iso?: string | null): string {
  if (!iso) return '';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

/** Va poniendo las barras mientras se escribe. */
function maskDate(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean);
  return parts.join('/');
}

/**
 * Formulario de producto, compartido por el alta y la edición: así los dos
 * flujos se ven y se comportan igual.
 */
export function ProductForm({
  initialValues,
  submitLabel,
  saving = false,
  error,
  onSubmit,
}: ProductFormProps) {
  const locations = useLocations();

  const [nombre, setNombre] = useState(initialValues?.nombre ?? '');
  const [locationId, setLocationId] = useState<number | null>(initialValues?.locationId ?? null);
  const [cantidad, setCantidad] = useState(initialValues?.cantidad ?? 1);
  const [cantidadMinima, setCantidadMinima] = useState(initialValues?.cantidadMinima ?? 1);
  const [vencimiento, setVencimiento] = useState(fromIsoDate(initialValues?.fechaVencimiento));
  const [scanAviso, setScanAviso] = useState<string | null>(null);

  const fechaInvalida = vencimiento.length > 0 && toIsoDate(vencimiento) === null;
  const puedeGuardar = nombre.trim().length > 0 && !fechaInvalida && !saving;

  return (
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
        />
        <ScanButton onPress={() => setScanAviso('El escaneo de códigos todavía no está disponible')} />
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

      {scanAviso ? <Text variant="caption">{scanAviso}</Text> : null}

      {error ? (
        <Text variant="caption" color={colors.accent}>
          {error}
        </Text>
      ) : null}

      <View style={styles.cta}>
        <Button
          title={submitLabel}
          loading={saving}
          disabled={!puedeGuardar}
          onPress={() =>
            onSubmit({
              nombre: nombre.trim(),
              locationId,
              cantidad,
              cantidadMinima,
              fechaVencimiento: vencimiento ? toIsoDate(vencimiento) : null,
            })
          }
        />
      </View>
    </ScrollView>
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
