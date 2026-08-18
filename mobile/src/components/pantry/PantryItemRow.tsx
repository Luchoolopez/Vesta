import { StyleSheet, View } from 'react-native';
import { Card, LocationIcon, Text } from '@/components/ui';
import { QuantityStepper } from './QuantityStepper';
import type { PantryItem } from '@/api/pantry.api';
import { colors, spacing } from '@/theme';

export type PantryItemRowProps = {
  item: PantryItem;
  onAdjust: (delta: number) => void;
  adjusting?: boolean;
};

/** Fila de producto en la despensa, con su control de cantidad. */
export function PantryItemRow({ item, onAdjust, adjusting = false }: PantryItemRowProps) {
  const belowMin = item.cantidad <= item.cantidadMinima;

  return (
    <Card style={styles.card}>
      <View style={styles.left}>
        <Text variant="chip" numberOfLines={1}>
          {item.product.nombre}
        </Text>
        <View style={styles.meta}>
          <Text variant="badge">{item.product.unidad}</Text>
          {item.product.location ? (
            <View style={styles.location}>
              <LocationIcon name={item.product.location.icono} size={12} color={colors.textSubtle} />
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

      <QuantityStepper value={item.cantidad} onChange={onAdjust} disabled={adjusting} />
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
});
