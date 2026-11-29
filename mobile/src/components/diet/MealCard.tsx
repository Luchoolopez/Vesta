import { Pressable, StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { Text } from '@/components/ui';
import type { PlanMeal } from '@/api/diet.api';
import { MOMENTO_LABEL } from '@/utils/dieta';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';
import { MomentoIcon } from './MomentoIcon';

export type MealCardProps = {
  comida: PlanMeal;
  onPress: () => void;
  onToggle: () => void;
};

/**
 * Comida del plan en el calendario. Toda la tarjeta abre la receta; el círculo
 * de la derecha es el seguimiento ("ya la comí").
 */
export function MealCard({ comida, onPress, onToggle }: MealCardProps) {
  const meta = [`${comida.calorias} kcal`, comida.tiempoMinutos ? `${comida.tiempoMinutos} min` : null]
    .filter(Boolean)
    .join(' · ');
  const faltan = comida.ingredientesFaltantes;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${MOMENTO_LABEL[comida.momento]}: ${comida.titulo}`}
      accessibilityHint="Abre la receta"
      onPress={onPress}
      style={({ pressed }) => [styles.card, comida.completada && styles.cardHecha, pressed && styles.pressed]}
    >
      <View style={styles.icono}>
        <MomentoIcon momento={comida.momento} size={sizes.iconLg} color={colors.brand} />
      </View>

      <View style={styles.cuerpo}>
        <Text style={styles.momento}>
          {MOMENTO_LABEL[comida.momento].toUpperCase()} · {meta}
        </Text>
        <Text style={[styles.titulo, comida.completada && styles.tituloHecho]} numberOfLines={2}>
          {comida.titulo}
        </Text>
        {comida.descripcion && !comida.completada ? (
          <Text style={styles.descripcion} numberOfLines={1}>
            {comida.descripcion}
          </Text>
        ) : null}

        {/* Si ya la comió, qué falta comprar deja de importar. */}
        {!comida.completada ? (
          <View style={[styles.pill, faltan > 0 && styles.pillFalta]}>
            <Text style={[styles.pillTexto, faltan > 0 && styles.pillTextoFalta]}>
              {faltan === 0
                ? 'Todo en tu despensa'
                : `Falta${faltan === 1 ? '' : 'n'} ${faltan} de ${comida.ingredientesTotal} ingredientes`}
            </Text>
          </View>
        ) : null}
      </View>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: comida.completada }}
        accessibilityLabel={comida.completada ? 'Desmarcar como comida' : 'Marcar como comida'}
        hitSlop={10}
        onPress={onToggle}
        style={[styles.check, comida.completada && styles.checkHecho]}
      >
        {comida.completada ? <Check size={sizes.iconSm} color={colors.textOnBrand} strokeWidth={3} /> : null}
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    padding: spacing['3xl'],
  },
  cardHecha: {
    backgroundColor: colors.surfaceMuted,
  },
  pressed: {
    opacity: 0.85,
  },
  icono: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: radii.xl,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cuerpo: {
    flex: 1,
    gap: spacing.xs,
  },
  momento: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.tab,
    letterSpacing: 0.4,
    color: colors.textSoft,
  },
  titulo: {
    fontFamily: fonts.headingSemibold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
  tituloHecho: {
    color: colors.textSubtle,
    textDecorationLine: 'line-through',
  },
  descripcion: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textMuted,
  },
  pill: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
    backgroundColor: colors.brandSoft,
    borderRadius: radii.sm,
  },
  pillFalta: {
    backgroundColor: colors.accentSoft,
  },
  pillTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.tab,
    color: colors.brand,
  },
  pillTextoFalta: {
    color: colors.accent,
  },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.brandBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkHecho: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
});
