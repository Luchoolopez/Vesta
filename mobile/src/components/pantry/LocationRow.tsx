import { Pressable, StyleSheet, View } from 'react-native';
import { IconBox, LocationIcon, Text } from '@/components/ui';
import type { Location } from '@/api/location.api';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';

export type LocationRowProps = {
  location: Location;
  onPress?: () => void;
  /** Abre el menú de la ubicación (renombrar / eliminar). */
  onOptions?: () => void;
};

/**
 * Fila de ubicación del listado de la despensa.
 * Sin borde a propósito: en el diseño la fila es una superficie blanca lisa
 * sobre el fondo gris de la pantalla.
 */
export function LocationRow({ location, onPress, onOptions }: LocationRowProps) {
  const count = Number(location.productCount) || 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={location.nombre}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.left}>
        <IconBox>
          <LocationIcon name={location.icono} />
        </IconBox>
        <Text style={styles.nombre} numberOfLines={1}>
          {location.nombre}
        </Text>
      </View>

      <View style={styles.right}>
        <View style={styles.badge}>
          <Text variant="badge">
            {count} {count === 1 ? 'producto' : 'productos'}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Opciones de ${location.nombre}`}
          onPress={onOptions}
          hitSlop={6}
          style={({ pressed }) => [styles.options, pressed && styles.pressed]}
        >
          <Text style={styles.optionsText}>⋯</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing['2xl'],
    gap: spacing.xl,
  },
  pressed: {
    opacity: 0.8,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  nombre: {
    flex: 1,
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
  },
  options: {
    width: 28,
    height: 28,
    borderRadius: radii.input,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsText: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.md,
    color: colors.textSubtle,
  },
});
