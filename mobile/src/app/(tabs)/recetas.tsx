import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { CookingPot, Sparkles } from 'lucide-react-native';
import { RecipeCard } from '@/components/recipes/RecipeCard';
import { Button, EmptyState, Screen, Text } from '@/components/ui';
import { useRecipes, useSuggestRecipes } from '@/hooks/useRecipes';
import { ApiError } from '@/api/client';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

export default function Recetas() {
  const recipes = useRecipes();
  const suggest = useSuggestRecipes();
  const [error, setError] = useState<string | null>(null);

  const items = recipes.data ?? [];

  const onSuggest = async () => {
    setError(null);
    try {
      await suggest.mutateAsync();
    } catch (err) {
      // El backend ya devuelve mensajes claros para IA caída (503) y para el
      // límite de sugerencias por hora (429).
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    }
  };

  return (
    <Screen edges={['top']}>
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={styles.eyebrow}>Vesta AI Suggest</Text>
          <Text variant="title">Recetas con lo que tienes</Text>
        </View>
        <View style={styles.aiBadge}>
          <Sparkles size={sizes.iconMd} color={colors.accent} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={recipes.isRefetching && !recipes.isLoading}
            onRefresh={() => void recipes.refetch()}
            tintColor={colors.accent}
          />
        }
      >
        <View style={styles.banner}>
          <Sparkles size={sizes.iconXl} color={colors.accent} />
          <Text style={styles.bannerText}>
            {items.length > 0 ? (
              <>
                Analizamos tu despensa y encontramos{' '}
                <Text style={styles.bannerStrong}>
                  {items.length} {items.length === 1 ? 'receta' : 'recetas'}
                </Text>{' '}
                que podés preparar con lo que ya tenés.
              </>
            ) : (
              'Analizamos tu despensa para proponerte recetas con lo que ya tenés y evitar el desperdicio.'
            )}
          </Text>
        </View>

        {recipes.isLoading ? (
          <ActivityIndicator color={colors.accent} style={styles.loader} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<CookingPot size={50} color={colors.accent} />}
            tone={colors.accentSoft}
            title="Todavía no hay recetas"
            message="Agregá productos a tu despensa y te sugeriremos recetas que podés preparar."
            actionLabel="Ir a mi despensa"
            onAction={() => router.push('/')}
          />
        ) : (
          items.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              onPress={() => router.push({ pathname: '/receta', params: { id: String(recipe.id) } })}
            />
          ))
        )}

        {error ? (
          <Text variant="caption" color={colors.danger} style={styles.error}>
            {error}
          </Text>
        ) : null}
      </ScrollView>

      <View style={styles.action}>
        <Button
          title={suggest.isPending ? 'Pensando recetas…' : 'Sugerir más recetas'}
          variant="accent"
          loading={suggest.isPending}
          icon={<Sparkles size={sizes.iconMd} color={colors.textOnBrand} />}
          onPress={onSuggest}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.xl,
    gap: spacing.xl,
  },
  titleBlock: {
    flex: 1,
    gap: spacing.xxs,
  },
  eyebrow: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.accent,
  },
  aiBadge: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing['4xl'],
    gap: spacing['3xl'],
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    backgroundColor: colors.accentSoft,
    borderRadius: radii.button,
    padding: spacing['3xl'],
  },
  bannerText: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.4,
    color: colors.textMuted,
  },
  bannerStrong: {
    fontFamily: fonts.bodyBold,
    color: colors.accent,
  },
  loader: {
    marginTop: spacing['4xl'],
  },
  empty: {
    textAlign: 'center',
    marginTop: spacing['4xl'],
  },
  error: {
    textAlign: 'center',
  },
  action: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing['4xl'],
  },
});
