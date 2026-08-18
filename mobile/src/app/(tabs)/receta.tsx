import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Check, ShoppingCart, Sparkles, UtensilsCrossed } from 'lucide-react-native';
import { Screen, Text } from '@/components/ui';
import { useRecipe } from '@/hooks/useRecipes';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

export default function RecetaDetalle() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const { data: receta, isLoading } = useRecipe(id);

  const stats = [
    receta?.tiempoMinutos ? `⏱️ ${receta.tiempoMinutos} min` : null,
    receta?.porciones ? `👥 ${receta.porciones} porciones` : null,
    receta?.dificultad ? `🥗 ${receta.dificultad}` : null,
  ].filter(Boolean) as string[];

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/*
          El diseño lleva una foto del plato, pero Gemini devuelve solo texto.
          Va el mismo marcador que en las tarjetas del listado.
        */}
        <View style={styles.hero}>
          <UtensilsCrossed size={48} color={colors.accent} />

          <View style={styles.heroOverlay}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Volver"
              onPress={() => router.back()}
              style={({ pressed }) => [styles.circleBack, pressed && styles.pressed]}
            >
              <ArrowLeft size={sizes.iconLg} color={colors.text} />
            </Pressable>

            <View style={styles.aiTag}>
              <Sparkles size={12} color={colors.textOnBrand} />
              <Text style={styles.aiTagText}>AI Recomendado</Text>
            </View>
          </View>
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.accent} style={styles.loader} />
        ) : !receta ? (
          <Text variant="caption" style={styles.empty}>
            No encontramos esa receta.
          </Text>
        ) : (
          <>
            <View style={styles.meta}>
              <Text variant="title">{receta.titulo}</Text>
              {stats.length > 0 ? (
                <View style={styles.stats}>
                  {stats.map((s, i) => (
                    <View key={s} style={styles.statItem}>
                      {i > 0 ? <Text style={styles.statSep}>•</Text> : null}
                      <Text style={styles.statText}>{s}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Ingredientes</Text>
              <View style={styles.ingList}>
                {receta.ingredientesDetalle.map((ing) => (
                  <View key={ing.nombre} style={styles.ingRow}>
                    <View style={styles.ingLeft}>
                      <View style={[styles.ingCheck, !ing.disponible && styles.ingCheckFalta]}>
                        {ing.disponible ? (
                          <Check size={12} color={colors.brand} strokeWidth={3} />
                        ) : (
                          <ShoppingCart size={12} color={colors.accent} />
                        )}
                      </View>
                      <Text style={styles.ingNombre}>{ing.nombre}</Text>
                    </View>

                    <View style={[styles.ingBadge, !ing.disponible && styles.ingBadgeFalta]}>
                      <Text
                        style={[styles.ingBadgeText, !ing.disponible && styles.ingBadgeTextFalta]}
                      >
                        {ing.disponible ? 'En Despensa' : 'Falta comprar'}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Preparación paso a paso</Text>
              <View style={styles.stepList}>
                {receta.pasos.map((paso, i) => (
                  <View key={paso} style={styles.stepRow}>
                    <View style={styles.stepNum}>
                      <Text style={styles.stepNumText}>{i + 1}</Text>
                    </View>
                    <Text style={styles.stepText}>{paso}</Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: spacing['5xl'],
  },
  hero: {
    height: 220,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing['3xl'],
  },
  circleBack: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  aiTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    backgroundColor: colors.accent,
    borderRadius: radii.illustration,
  },
  aiTagText: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.textOnBrand,
  },
  meta: {
    paddingTop: spacing['4xl'],
    paddingHorizontal: spacing.screen,
    gap: spacing.xl,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing['3xl'],
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3xl'],
  },
  statSep: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    color: colors.textSubtle,
  },
  statText: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    color: colors.textMuted,
  },
  section: {
    paddingTop: spacing.screen,
    paddingHorizontal: spacing.screen,
    gap: spacing.xl,
  },
  sectionTitle: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.lg,
    color: colors.text,
  },
  ingList: {
    gap: spacing.md,
  },
  ingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.xl,
  },
  ingLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  ingCheck: {
    width: 20,
    height: 20,
    borderRadius: radii.xs,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ingCheckFalta: {
    backgroundColor: colors.accentSoft,
  },
  ingNombre: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  ingBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.brandSoft,
    borderRadius: radii.sm,
  },
  ingBadgeFalta: {
    backgroundColor: colors.accentSoft,
  },
  ingBadgeText: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.brand,
  },
  ingBadgeTextFalta: {
    color: colors.accent,
  },
  stepList: {
    gap: spacing.xl,
  },
  stepRow: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: radii.xl,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.badge,
    color: colors.brand,
  },
  stepText: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.4,
    color: colors.textMuted,
  },
  loader: {
    marginTop: spacing['5xl'],
  },
  empty: {
    textAlign: 'center',
    marginTop: spacing['5xl'],
  },
});
