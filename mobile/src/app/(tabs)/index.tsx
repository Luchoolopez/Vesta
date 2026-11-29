import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SlidersHorizontal, Sparkles } from 'lucide-react-native';
import { PantryRecipes } from '@/components/recipes/PantryRecipes';
import { WeeklyPlan } from '@/components/diet/WeeklyPlan';
import { InstallBanner } from '@/components/InstallBanner';
import { Screen, SegmentedControl, Text } from '@/components/ui';
import { useNutritionProfile } from '@/hooks/useDiet';
import { colors, fonts, fontSizes, sizes, spacing } from '@/theme';

type Vista = 'semana' | 'despensa';

const VISTAS = [
  { value: 'semana' as const, label: 'Mi semana' },
  { value: 'despensa' as const, label: 'Con lo que tengo' },
];

/**
 * Pestaña Comidas: junta las dos formas de decidir qué comer.
 *
 * - **Mi semana**: el plan de dieta (verde, como el resto de la app).
 * - **Con lo que tengo**: las recetas IA desde la despensa (terracota, la
 *   identidad que ya tenía la sección de IA).
 *
 * Se agruparon en una sola pestaña para no sumar un sexto botón a la barra y
 * descentrar la cámara. La vista elegida va en la URL (`?vista=`) para poder
 * entrar directo a una desde otro lado.
 */
export default function Comidas() {
  const params = useLocalSearchParams<{ vista?: Vista }>();
  const vista: Vista = params.vista === 'despensa' ? 'despensa' : 'semana';
  const profile = useNutritionProfile();

  const enSemana = vista === 'semana';

  return (
    <Screen edges={['top']}>
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={[styles.eyebrow, !enSemana && styles.eyebrowIa]}>
            {enSemana ? 'Plan de alimentación' : 'Vesta AI Suggest'}
          </Text>
          <Text variant="title">{enSemana ? 'Tu semana de comidas' : 'Recetas con lo que tenés'}</Text>
        </View>

        {enSemana ? (
          profile.data ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Editar mis preferencias de dieta"
              onPress={() => router.push('/configurar-dieta')}
              hitSlop={6}
              style={({ pressed }) => [styles.badge, styles.badgeBrand, pressed && styles.pressed]}
            >
              <SlidersHorizontal size={sizes.iconMd} color={colors.brand} />
            </Pressable>
          ) : null
        ) : (
          <View style={[styles.badge, styles.badgeIa]}>
            <Sparkles size={sizes.iconMd} color={colors.accent} />
          </View>
        )}
      </View>

      <SegmentedControl
        options={VISTAS}
        value={vista}
        onChange={(v) => router.setParams({ vista: v })}
        style={styles.segmented}
      />

      {/* Antes que las vistas: sus hojas inferiores tienen que quedar por encima. */}
      <InstallBanner />

      {enSemana ? <WeeklyPlan /> : <PantryRecipes />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xl,
    paddingBottom: spacing['3xl'],
    gap: spacing.xl,
  },
  titleBlock: {
    flex: 1,
    gap: spacing.xxs,
  },
  eyebrow: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.brand,
  },
  eyebrowIa: {
    color: colors.accent,
  },
  badge: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeBrand: {
    backgroundColor: colors.brandSoft,
  },
  badgeIa: {
    backgroundColor: colors.accentSoft,
  },
  pressed: {
    opacity: 0.7,
  },
  segmented: {
    marginHorizontal: spacing.screen,
    marginBottom: spacing['3xl'],
  },
});
