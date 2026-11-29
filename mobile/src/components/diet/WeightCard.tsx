import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Scale, TrendingDown, TrendingUp } from 'lucide-react-native';
import { Button, Text } from '@/components/ui';
import type { WeightSummary } from '@/api/diet.api';
import { cambioEsBueno, fechaCorta, formatearCambioKg, formatearKg } from '@/utils/dieta';
import { colors, fonts, fontSizes, radii, shadows, sizes, spacing } from '@/theme';
import { WeightChart } from './WeightChart';

/** Después de cuántos días sin pesarse se sugiere hacerlo. */
const DIAS_PARA_RECORDAR = 7;

export type WeightCardProps = {
  peso: WeightSummary;
  onRegistrar: () => void;
};

/**
 * Resumen del peso en "Mi semana": el valor actual, cuánto cambió desde el
 * inicio y la tendencia en miniatura. Tocándola se abre el detalle con el
 * gráfico completo y el historial.
 */
export function WeightCard({ peso, onRegistrar }: WeightCardProps) {
  const { actual, inicial, cambioKg } = peso;
  const bueno = cambioKg !== null ? cambioEsBueno(cambioKg, peso.objetivo) : null;
  const recordar = peso.diasDesdeUltimo !== null && peso.diasDesdeUltimo >= DIAS_PARA_RECORDAR;
  const Flecha = cambioKg !== null && cambioKg > 0 ? TrendingUp : TrendingDown;

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Abre el gráfico y el historial"
        onPress={() => router.push('/peso')}
        style={({ pressed }) => [styles.top, pressed && styles.pressed]}
      >
        <View style={styles.icono}>
          <Scale size={sizes.iconMd} color={colors.brand} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.titulo}>Tu peso</Text>
          <View style={styles.valorFila}>
            <Text style={styles.valor}>{actual ? formatearKg(actual.pesoKg) : '—'}</Text>
            {cambioKg !== null && cambioKg !== 0 && inicial ? (
              <View style={[styles.delta, bueno === false && styles.deltaMal]}>
                <Flecha size={12} color={bueno === false ? colors.accent : colors.brand} />
                <Text style={styles.deltaTexto}>
                  {formatearCambioKg(cambioKg)} desde el {fechaCorta(inicial.fecha)}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
        <ChevronRight size={sizes.iconMd} color={colors.textSubtle} />
      </Pressable>

      {peso.registros.length > 1 ? <WeightChart registros={peso.registros} alto={48} mini /> : null}

      {recordar ? (
        <Text variant="caption">
          Hace {peso.diasDesdeUltimo} días que no te pesás. Anotarlo una vez por semana alcanza.
        </Text>
      ) : null}

      <Button title="Registrar peso" variant="secondary" onPress={onRegistrar} style={styles.boton} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xl,
    padding: spacing['3xl'],
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    ...shadows.card,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  pressed: {
    opacity: 0.8,
  },
  icono: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
    gap: spacing.xxs,
  },
  titulo: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.textSoft,
  },
  valorFila: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  valor: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.xl,
    color: colors.text,
  },
  delta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
    backgroundColor: colors.brandSoft,
    borderRadius: radii.pill,
  },
  deltaMal: {
    backgroundColor: colors.accentSoft,
  },
  deltaTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.tab,
    color: colors.text,
  },
  boton: {
    height: 44,
  },
});
