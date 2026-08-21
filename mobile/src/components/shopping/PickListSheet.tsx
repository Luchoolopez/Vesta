import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { BottomSheet, Button, Text } from '@/components/ui';
import type { ShoppingList, Sugerencia } from '@/api/shopping.api';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

export type PickListSheetProps = {
  /** Sugerencia que se está mandando a una lista; null cierra la hoja. */
  sugerencia: Sugerencia | null;
  lists: ShoppingList[];
  onClose: () => void;
  onPick: (listId: number) => void;
  onCreateList: () => void;
  saving?: boolean;
};

/**
 * Elige a qué lista mandar una sugerencia. Es el paso que convierte algo
 * calculado en un ítem real y comprable.
 */
export function PickListSheet({
  sugerencia,
  lists,
  onClose,
  onPick,
  onCreateList,
  saving = false,
}: PickListSheetProps) {
  return (
    <BottomSheet visible={sugerencia !== null} onClose={onClose} title="¿A qué lista?">
      {sugerencia ? (
        <Text variant="caption">
          {sugerencia.nombre} · {sugerencia.cantidadSugerida} {sugerencia.unidad}
        </Text>
      ) : null}

      {lists.length === 0 ? (
        <>
          <Text variant="caption">
            Todavía no tenés ninguna lista. Creá una para poder mandar productos.
          </Text>
          <Button title="Crear lista" onPress={onCreateList} />
        </>
      ) : (
        <View style={styles.rows}>
          {lists.map((list) => (
            <Pressable
              key={list.id}
              accessibilityRole="button"
              accessibilityLabel={`Agregar a ${list.nombre}`}
              disabled={saving}
              onPress={() => onPick(list.id)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.rowText}>
                <Text style={styles.nombre} numberOfLines={1}>
                  {list.nombre}
                </Text>
                <Text style={styles.count}>
                  {list.items.length} {list.items.length === 1 ? 'producto' : 'productos'}
                </Text>
              </View>
              <ChevronRight size={sizes.iconMd} color={colors.textSubtle} />
            </Pressable>
          ))}
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  rows: {
    gap: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    padding: spacing['3xl'],
    gap: spacing.xl,
  },
  pressed: {
    opacity: 0.7,
  },
  rowText: {
    flex: 1,
    gap: spacing.xxs,
  },
  nombre: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  count: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
  },
});
