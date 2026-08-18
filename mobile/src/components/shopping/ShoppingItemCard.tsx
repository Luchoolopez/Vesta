import { Pressable, StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { Text } from '@/components/ui';
import type { ShoppingItem } from '@/api/shopping.api';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';

export type ShoppingItemCardProps = {
  item: ShoppingItem;
  onToggle: () => void;
};

/**
 * Subtítulo de la fila. Mientras está pendiente muestra el stock; una vez
 * comprado, si se repuso, avisa que ya entró a la despensa.
 */
function detailLabel(item: ShoppingItem): string | null {
  if (item.comprado) return item.repuesto ? 'Agregado a despensa' : null;
  const pantry = item.product?.pantryItem;
  if (!pantry) return null;
  return `${pantry.cantidad} en stock / min ${pantry.cantidadMinima}`;
}

/** Fila de la lista de compras: checkbox, nombre, stock y cuánto comprar. */
export function ShoppingItemCard({ item, onToggle }: ShoppingItemCardProps) {
  const detalle = detailLabel(item);
  const unidad = item.product?.unidad ?? '';

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: item.comprado }}
      accessibilityLabel={item.nombre}
      onPress={onToggle}
      style={({ pressed }) => [
        styles.card,
        item.comprado && styles.cardDone,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.left}>
        <View style={[styles.checkbox, item.comprado && styles.checkboxOn]}>
          {item.comprado ? <Check size={12} color={colors.textOnBrand} strokeWidth={3} /> : null}
        </View>

        <View style={styles.details}>
          <Text style={[styles.nombre, item.comprado && styles.nombreDone]} numberOfLines={1}>
            {item.nombre}
          </Text>
          {detalle ? <Text style={styles.detalle}>{detalle}</Text> : null}
        </View>
      </View>

      <View style={styles.qty}>
        <Text style={styles.qtyText}>
          {item.cantidad}
          {unidad ? ` ${unidad}` : ''}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    padding: spacing['3xl'],
    gap: spacing.xl,
  },
  cardDone: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.75,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  details: {
    flex: 1,
    gap: spacing.xxs,
  },
  nombre: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  nombreDone: {
    textDecorationLine: 'line-through',
  },
  detalle: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
  },
  qty: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
  },
  qtyText: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.textMuted,
  },
});
