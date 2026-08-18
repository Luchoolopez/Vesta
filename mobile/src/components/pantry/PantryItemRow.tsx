import { StyleSheet, View } from 'react-native';
import { Pencil } from 'lucide-react-native';
import { Card, LocationIcon, Text } from '@/components/ui';
import type { PantryItem } from '@/api/pantry.api';
import { colors, fonts, fontSizes, sizes, spacing } from '@/theme';

export type PantryItemRowProps = {
  item: PantryItem;
  /** Abre la edición. La cantidad se cambia ahí, no con toques sueltos. */
  onEdit: () => void;
};

/**
 * Fila de producto en la despensa.
 *
 * La cantidad se muestra como dato, no como control: antes había un −/+ que
 * modificaba el stock con un toque y era fácil cambiarlo sin querer. Ahora se
 * edita desde el formulario, que además deja revisar antes de guardar.
 */
export function PantryItemRow({ item, onEdit }: PantryItemRowProps) {
  // Igual criterio que la regla del backend: hace falta reponer solo si está
  // estrictamente por debajo del mínimo.
  const belowMin = item.cantidad < item.cantidadMinima;

  return (
    <Card style={styles.card} onPress={onEdit}>
      <View style={styles.left}>
        <Text variant="chip" numberOfLines={1}>
          {item.product.nombre}
        </Text>
        <View style={styles.meta}>
          <Text variant="badge">{item.product.unidad}</Text>
          {item.product.location ? (
            <View style={styles.location}>
              <LocationIcon
                name={item.product.location.icono}
                size={12}
                color={colors.textSubtle}
              />
              <Text variant="badge">{item.product.location.nombre}</Text>
            </View>
          ) : null}
          {belowMin ? (
            <Text variant="badge" color={colors.accent}>
              Reponer
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.right}>
        <Text style={styles.cantidad}>{item.cantidad}</Text>
        <Pencil size={sizes.iconMd} color={colors.textMuted} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xl,
  },
  left: {
    flex: 1,
    gap: spacing.xs,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  cantidad: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
});
