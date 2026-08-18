import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { BottomSheet, Button, Chip, Field, Stepper, Text } from '@/components/ui';
import { useLocations } from '@/hooks/useLocations';
import { colors, fonts, fontSizes, spacing } from '@/theme';

export type AddManualValues = {
  nombre: string;
  locationId: number | null;
  cantidad: number;
};

export type AddManualSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (values: AddManualValues) => void;
  saving?: boolean;
  error?: string | null;
};

/** Hoja para sumar a la lista algo que no salió de la despensa. */
export function AddManualSheet({
  visible,
  onClose,
  onSubmit,
  saving = false,
  error,
}: AddManualSheetProps) {
  const locations = useLocations();
  const [nombre, setNombre] = useState('');
  const [locationId, setLocationId] = useState<number | null>(null);
  const [cantidad, setCantidad] = useState(1);

  const reset = () => {
    setNombre('');
    setLocationId(null);
    setCantidad(1);
  };

  const close = () => {
    reset();
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={close} title="Agregar a la lista">
      <Field label="Nombre del producto" tone="muted">
        <TextInput
          style={styles.input}
          value={nombre}
          onChangeText={setNombre}
          placeholder="Leche entera"
          placeholderTextColor={colors.textSubtle}
          autoFocus
        />
      </Field>

      <View style={styles.group}>
        <Text style={styles.label}>Ubicación</Text>
        <View style={styles.pills}>
          {(locations.data ?? []).map((loc) => (
            <Chip
              key={loc.id}
              label={loc.nombre}
              selected={locationId === loc.id}
              onPress={() => setLocationId(locationId === loc.id ? null : loc.id)}
            />
          ))}
        </View>
      </View>

      <Field label="Cantidad a comprar" bare>
        <Stepper value={cantidad} onChange={setCantidad} min={1} tone="muted" />
      </Field>

      {error ? (
        <Text variant="caption" color={colors.accent}>
          {error}
        </Text>
      ) : null}

      <Button
        title="Agregar producto"
        loading={saving}
        disabled={nombre.trim().length === 0 || saving}
        onPress={() => onSubmit({ nombre: nombre.trim(), locationId, cantidad })}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.base,
    color: colors.text,
    paddingVertical: 0,
  },
  group: {
    gap: spacing.md,
  },
  label: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.textMuted,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});
