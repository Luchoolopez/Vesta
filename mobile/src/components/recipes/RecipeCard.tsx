import { Pressable, StyleSheet, View } from 'react-native';
import { UtensilsCrossed } from 'lucide-react-native';
import { Text } from '@/components/ui';
import type { Recipe } from '@/api/recipe.api';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';

export type RecipeCardProps = {
  recipe: Recipe;
  onPress?: () => void;
};

/** Tarjeta de receta sugerida por la IA. */
export function RecipeCard({ recipe, onPress }: RecipeCardProps) {
  const total = recipe.ingredientes.length;
  const meta = [
    recipe.tiempoMinutos ? `${recipe.tiempoMinutos} min` : null,
    recipe.dificultad,
  ].filter(Boolean);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={recipe.titulo}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {/*
        El diseño muestra una foto del plato, pero las recetas las genera Gemini
        en texto: no hay imagen que mostrar. Va un marcador con la identidad de
        la sección de IA en vez de una foto rota o un stock genérico.
      */}
      <View style={styles.thumb}>
        <UtensilsCrossed size={32} color={colors.accent} />
      </View>

      <View style={styles.content}>
        <View style={styles.topLine}>
          <View style={styles.matchPill}>
            <Text style={styles.matchText}>
              {recipe.ingredientesDisponibles}/{total} ingredientes
            </Text>
          </View>

          {meta.length > 0 ? (
            <View style={styles.meta}>
              {meta.map((m, i) => (
                <Text key={m} style={styles.metaText}>
                  {i > 0 ? '• ' : ''}
                  {m}
                </Text>
              ))}
            </View>
          ) : null}
        </View>

        <Text style={styles.title}>{recipe.titulo}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.85,
  },
  thumb: {
    height: 150,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing['3xl'],
    gap: spacing.xl,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  matchPill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    backgroundColor: colors.accentSoft,
    borderRadius: radii.md,
  },
  matchText: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.badge,
    color: colors.accent,
  },
  meta: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  metaText: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.lg,
    color: colors.text,
  },
});
