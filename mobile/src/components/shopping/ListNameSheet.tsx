import { useEffect, useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { BottomSheet, Button, Field, Text } from '@/components/ui';
import { colors, fonts, fontSizes } from '@/theme';

export type ListNameSheetProps = {
  visible: boolean;
  /** Nombre actual cuando se está renombrando; vacío al crear. */
  initialName?: string;
  onClose: () => void;
  onSubmit: (nombre: string) => void;
  saving?: boolean;
  error?: string | null;
};

/** Hoja para crear o renombrar una lista. */
export function ListNameSheet({
  visible,
  initialName = '',
  onClose,
  onSubmit,
  saving = false,
  error,
}: ListNameSheetProps) {
  const editando = initialName.length > 0;
  const [nombre, setNombre] = useState(initialName);

  // La hoja no se desmonta entre aperturas, así que el valor hay que
  // resincronizarlo al abrir o quedaría el de la vez anterior.
  useEffect(() => {
    if (visible) setNombre(initialName);
  }, [visible, initialName]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={editando ? 'Renombrar lista' : 'Nueva lista'}
    >
      <Field label="Nombre de la lista" tone="muted">
        <TextInput
          style={styles.input}
          value={nombre}
          onChangeText={setNombre}
          placeholder="Compras Semanales"
          placeholderTextColor={colors.textSubtle}
          autoFocus
        />
      </Field>

      {error ? (
        <Text variant="caption" color={colors.accent}>
          {error}
        </Text>
      ) : null}

      <Button
        title={editando ? 'Guardar' : 'Crear lista'}
        loading={saving}
        disabled={nombre.trim().length === 0 || saving}
        onPress={() => onSubmit(nombre.trim())}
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
});
