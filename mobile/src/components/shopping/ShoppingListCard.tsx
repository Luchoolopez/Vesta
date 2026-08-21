import { LayoutAnimation, Pressable, StyleSheet, View } from 'react-native';
import { ChevronDown, ChevronUp, MoreHorizontal, Plus } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { ShoppingItemCard } from './ShoppingItemCard';
import type { ShoppingList } from '@/api/shopping.api';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

export type ShoppingListCardProps = {
  list: ShoppingList;
  expanded: boolean;
  onToggleExpand: () => void;
  onToggleItem: (itemId: number) => void;
  onAddProduct: () => void;
  onOptions: () => void;
};

/**
 * Tarjeta plegable de una lista (diseño `23:23`). Colapsada muestra solo el
 * encabezado; expandida, sus ítems y el atajo para sumar uno más.
 */
export function ShoppingListCard({
  list,
  expanded,
  onToggleExpand,
  onToggleItem,
  onAddProduct,
  onOptions,
}: ShoppingListCardProps) {
  const total = list.items.length;
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={`${list.nombre}, ${total} productos`}
          onPress={() => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            onToggleExpand();
          }}
          style={({ pressed }) => [styles.headerMain, pressed && styles.pressed]}
        >
          <Text style={styles.nombre} numberOfLines={1}>
            {list.nombre}
          </Text>
          <View style={styles.meta}>
            <Text style={styles.count}>
              {total} {total === 1 ? 'producto' : 'productos'}
            </Text>
            <Chevron size={sizes.iconMd} color={colors.textMuted} />
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Opciones de ${list.nombre}`}
          onPress={onOptions}
          hitSlop={spacing.md}
          style={({ pressed }) => [styles.optionsBtn, pressed && styles.pressed]}
        >
          <MoreHorizontal size={sizes.iconMd} color={colors.textSubtle} />
        </Pressable>
      </View>

      {expanded ? (
        <>
          {total > 0 ? (
            <View style={styles.items}>
              {list.items.map((item) => (
                <ShoppingItemCard
                  key={item.id}
                  item={item}
                  onToggle={() => {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    onToggleItem(item.id);
                  }}
                />
              ))}
            </View>
          ) : (
            <Text variant="caption" style={styles.empty}>
              Esta lista está vacía.
            </Text>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Agregar producto a ${list.nombre}`}
            onPress={onAddProduct}
            style={({ pressed }) => [styles.addRow, pressed && styles.pressed]}
          >
            <Plus size={sizes.iconSm} color={colors.brand} />
            <Text style={styles.addLabel}>Agregar producto</Text>
          </Pressable>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    padding: spacing['3xl'],
    gap: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  nombre: {
    flex: 1,
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  count: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.textMuted,
  },
  optionsBtn: {
    paddingLeft: spacing.xs,
  },
  pressed: {
    opacity: 0.7,
  },
  items: {
    gap: spacing.lg,
  },
  empty: {
    paddingVertical: spacing.md,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  addLabel: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.brand,
  },
});
