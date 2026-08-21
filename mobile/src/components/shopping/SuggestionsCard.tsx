import { LayoutAnimation, Pressable, StyleSheet, View } from 'react-native';
import { CalendarClock, ChevronDown, ChevronUp, Plus, ShoppingCart } from 'lucide-react-native';
import { Text } from '@/components/ui';
import type { Sugerencia } from '@/api/shopping.api';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

export type SuggestionsCardProps = {
  suggestions: Sugerencia[];
  expanded: boolean;
  onToggleExpand: () => void;
  onAddToList: (sugerencia: Sugerencia) => void;
};

/** Días entre hoy y una fecha `YYYY-MM-DD`, en días de calendario. */
function diasHasta(fecha: string): number {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const objetivo = new Date(`${fecha}T00:00:00`);
  return Math.round((objetivo.getTime() - hoy.getTime()) / 86_400_000);
}

/** Por qué está sugerido, en palabras. */
function motivoLabel(s: Sugerencia): string {
  if (s.motivo === 'por_vencer' && s.fechaVencimiento) {
    const dias = diasHasta(s.fechaVencimiento);
    if (dias <= 0) return 'Vence hoy';
    if (dias === 1) return 'Vence mañana';
    return `Vence en ${dias} días`;
  }
  return `${s.cantidad} en stock / min ${s.cantidadMinima}`;
}

/**
 * Tarjeta fija de sugerencias: lo que está por vencer o bajo el mínimo.
 *
 * No es una lista — el backend la calcula desde la despensa y no tiene filas
 * propias. Por eso los ítems no se tildan: se pasan a una lista real con `+`, y
 * recién ahí se compran. Va tintada de marca para que se lea distinta de las
 * listas de abajo.
 */
export function SuggestionsCard({
  suggestions,
  expanded,
  onToggleExpand,
  onAddToList,
}: SuggestionsCardProps) {
  const total = suggestions.length;
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`Sugerencias, ${total} productos`}
        onPress={() => {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          onToggleExpand();
        }}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}
      >
        <View style={styles.titleBlock}>
          <ShoppingCart size={sizes.iconMd} color={colors.brand} />
          <Text style={styles.titulo}>Sugerencias</Text>
        </View>
        <View style={styles.meta}>
          <Text style={styles.count}>
            {total} {total === 1 ? 'producto' : 'productos'}
          </Text>
          <Chevron size={sizes.iconMd} color={colors.brand} />
        </View>
      </Pressable>

      {expanded ? (
        total === 0 ? (
          <Text variant="caption" style={styles.empty}>
            No te falta nada por ahora. Cuando un producto baje de su mínimo o esté por vencer,
            aparece acá solo.
          </Text>
        ) : (
          <View style={styles.items}>
            {suggestions.map((s) => (
              <View key={s.productId} style={styles.item}>
                <View style={styles.itemLeft}>
                  {s.motivo === 'por_vencer' ? (
                    <CalendarClock size={sizes.iconLg} color={colors.accent} />
                  ) : (
                    <ShoppingCart size={sizes.iconLg} color={colors.textSubtle} />
                  )}
                  <View style={styles.itemDetails}>
                    <Text style={styles.itemNombre} numberOfLines={1}>
                      {s.nombre}
                    </Text>
                    <Text
                      style={[
                        styles.itemMotivo,
                        s.motivo === 'por_vencer' && styles.itemMotivoUrgente,
                      ]}
                    >
                      {motivoLabel(s)}
                    </Text>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Pasar ${s.nombre} a una lista`}
                  onPress={() => onAddToList(s)}
                  style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
                >
                  <Plus size={sizes.iconSm} color={colors.textOnBrand} />
                </Pressable>
              </View>
            ))}
          </View>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.brandSoft,
    borderWidth: 1,
    borderColor: colors.brandBorder,
    borderRadius: radii.card,
    padding: spacing['3xl'],
    gap: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  titleBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  titulo: {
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
    color: colors.brand,
  },
  pressed: {
    opacity: 0.7,
  },
  items: {
    gap: spacing.lg,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: spacing['3xl'],
    gap: spacing.xl,
  },
  itemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  itemDetails: {
    flex: 1,
    gap: spacing.xxs,
  },
  itemNombre: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  itemMotivo: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
  },
  itemMotivoUrgente: {
    color: colors.accent,
  },
  addBtn: {
    width: sizes.iconBox,
    height: sizes.iconBox,
    borderRadius: radii.lg,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    paddingVertical: spacing.md,
  },
});
