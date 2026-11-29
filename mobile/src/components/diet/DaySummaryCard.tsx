import { StyleSheet, View } from 'react-native';
import { Flame } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { formatearKcal, type ResumenDia } from '@/utils/dieta';
import { colors, fonts, fontSizes, radii, shadows, sizes, spacing } from '@/theme';

export type DaySummaryCardProps = {
  titulo: string;
  esHoy: boolean;
  resumen: ResumenDia;
  caloriasObjetivo: number;
};

/**
 * Progreso del día: calorías de lo que ya se marcó como comido contra el
 * objetivo, y los macros que suma el plan de ese día.
 */
export function DaySummaryCard({ titulo, esHoy, resumen, caloriasObjetivo }: DaySummaryCardProps) {
  const progreso = Math.min(resumen.caloriasHechas / caloriasObjetivo, 1);

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.tituloFila}>
          <Text style={styles.titulo}>{titulo}</Text>
          {esHoy ? (
            <View style={styles.hoy}>
              <Text style={styles.hoyTexto}>Hoy</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.comidas}>
          {resumen.hechas}/{resumen.total} comidas
        </Text>
      </View>

      <View style={styles.kcalFila}>
        <Flame size={sizes.iconMd} color={colors.accent} />
        <Text style={styles.kcal}>{formatearKcal(resumen.caloriasHechas)}</Text>
        <Text style={styles.kcalObjetivo}>/ {formatearKcal(caloriasObjetivo)} kcal</Text>
      </View>

      <View
        style={styles.barra}
        accessibilityRole="progressbar"
        accessibilityLabel="Calorías consumidas del día"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(progreso * 100) }}
      >
        <View style={[styles.barraLlena, { width: `${progreso * 100}%` }]} />
      </View>

      <View style={styles.macros}>
        <Macro label="Proteínas" valor={resumen.proteinasG} />
        <Macro label="Carbohidratos" valor={resumen.carbohidratosG} />
        <Macro label="Grasas" valor={resumen.grasasG} />
      </View>
    </View>
  );
}

function Macro({ label, valor }: { label: string; valor: number }) {
  return (
    <View style={styles.macro}>
      <Text style={styles.macroValor}>{valor} g</Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    padding: spacing['3xl'],
    gap: spacing.xl,
    ...shadows.card,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tituloFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  titulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
  hoy: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
    backgroundColor: colors.brandSoft,
    borderRadius: radii.pill,
  },
  hoyTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.tab,
    color: colors.brand,
  },
  comidas: {
    fontFamily: fonts.bodyMedium,
    fontSize: fontSizes.badge,
    color: colors.textSoft,
  },
  kcalFila: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  kcal: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.title,
    color: colors.text,
  },
  kcalObjetivo: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    color: colors.textSoft,
  },
  barra: {
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.brandSoft,
    overflow: 'hidden',
  },
  barraLlena: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.brand,
  },
  macros: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  macro: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.lg,
  },
  macroValor: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  macroLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.tab,
    color: colors.textSoft,
  },
});
