import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { BottomSheet, Button, Field, LocationIcon, Text } from '@/components/ui';
import { ICONOS, type IconoUbicacion, type Location } from '@/api/location.api';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

export type LocationSheetProps = {
  visible: boolean;
  /** Si viene una ubicación, la hoja edita; si no, crea. */
  location?: Location | null;
  onClose: () => void;
  onSubmit: (values: { nombre: string; icono: IconoUbicacion }) => void;
  saving?: boolean;
  error?: string | null;
};

/** Alta y renombrado de ubicaciones. */
export function LocationSheet({
  visible,
  location,
  onClose,
  onSubmit,
  saving = false,
  error,
}: LocationSheetProps) {
  const editando = !!location;
  const [nombre, setNombre] = useState('');
  const [icono, setIcono] = useState<IconoUbicacion>('other');

  // Al abrir, precarga lo que corresponda (la hoja no se desmonta entre usos).
  useEffect(() => {
    if (!visible) return;
    setNombre(location?.nombre ?? '');
    setIcono((location?.icono as IconoUbicacion) ?? 'other');
  }, [visible, location]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={editando ? 'Editar ubicación' : 'Nueva ubicación'}
    >
      <Field label="Nombre" tone="muted">
        <TextInput
          style={styles.input}
          value={nombre}
          onChangeText={setNombre}
          placeholder="Alacena"
          placeholderTextColor={colors.textSubtle}
          autoFocus
        />
      </Field>

      <View style={styles.group}>
        <Text style={styles.label}>Ícono</Text>
        <View style={styles.iconos}>
          {ICONOS.map((slug) => {
            const seleccionado = icono === slug;
            return (
              <Pressable
                key={slug}
                accessibilityRole="button"
                accessibilityLabel={`Ícono ${slug}`}
                accessibilityState={{ selected: seleccionado }}
                onPress={() => setIcono(slug)}
                style={({ pressed }) => [
                  styles.iconoBtn,
                  seleccionado && styles.iconoBtnOn,
                  pressed && styles.pressed,
                ]}
              >
                <LocationIcon
                  name={slug}
                  size={sizes.iconLg}
                  color={seleccionado ? colors.textOnBrand : colors.text}
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      {error ? (
        <Text variant="caption" color={colors.accent}>
          {error}
        </Text>
      ) : null}

      <Button
        title={editando ? 'Guardar cambios' : 'Crear ubicación'}
        loading={saving}
        disabled={nombre.trim().length === 0 || saving}
        onPress={() => onSubmit({ nombre: nombre.trim(), icono })}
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
  iconos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  iconoBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.xl,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconoBtnOn: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  pressed: {
    opacity: 0.75,
  },
});
